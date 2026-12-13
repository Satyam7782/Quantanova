package edu.mru.quantanova.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Duration;
import java.time.Instant;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.support.AbstractValueAdaptingCache;
import org.springframework.cache.support.SimpleCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.Ordered;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Lightweight zero-cost in-memory TTL cache configuration for read-heavy public endpoints.
 * Ordered ahead of transaction management so cache lookups/puts wrap completed transactions.
 */
@Configuration
@EnableCaching(order = Ordered.LOWEST_PRECEDENCE - 1)
public class CacheConfig {

    public static final String CACHE_PUBLIC_CONFIG = "publicConfig";
    public static final String CACHE_HEALTH_STATUS = "healthStatus";
    public static final String CACHE_DOMAINS = "domains";
    public static final String CACHE_COMMITTEE = "committee";
    public static final String CACHE_ANNOUNCEMENTS = "announcements";
    public static final String CACHE_PUBLIC_EVENTS = "publicEvents";
    public static final String CACHE_PUBLIC_PROJECTS = "publicProjects";
    public static final String CACHE_PUBLIC_ACHIEVEMENTS = "publicAchievements";
    public static final String CACHE_PUBLIC_RESOURCES = "publicResources";
    public static final String CACHE_PUBLIC_GALLERY = "publicGallery";

    @Bean
    public CacheManager cacheManager() {
        SimpleCacheManager manager = new SimpleCacheManager();
        manager.setCaches(List.of(
                new TtlBoundedCache(CACHE_PUBLIC_CONFIG, Duration.ofSeconds(120), 16),
                new TtlBoundedCache(CACHE_HEALTH_STATUS, Duration.ofSeconds(60), 8),
                new TtlBoundedCache(CACHE_DOMAINS, Duration.ofSeconds(300), 16),
                new TtlBoundedCache(CACHE_COMMITTEE, Duration.ofSeconds(180), 16),
                new TtlBoundedCache(CACHE_ANNOUNCEMENTS, Duration.ofSeconds(60), 16),
                new TtlBoundedCache(CACHE_PUBLIC_EVENTS, Duration.ofSeconds(30), 64),
                new TtlBoundedCache(CACHE_PUBLIC_PROJECTS, Duration.ofSeconds(120), 64),
                new TtlBoundedCache(CACHE_PUBLIC_ACHIEVEMENTS, Duration.ofSeconds(120), 64),
                new TtlBoundedCache(CACHE_PUBLIC_RESOURCES, Duration.ofSeconds(120), 64),
                new TtlBoundedCache(CACHE_PUBLIC_GALLERY, Duration.ofSeconds(120), 64)
        ));
        return manager;
    }

    /**
     * Ensures per-thread cache miss generation markers are cleared at the end of every HTTP request,
     * even if a @Cacheable target throws an exception before cache.put() executes.
     */
    @Bean
    public FilterRegistrationBean<OncePerRequestFilter> cacheMissThreadLocalCleanupFilter(CacheManager cacheManager) {
        FilterRegistrationBean<OncePerRequestFilter> registration = new FilterRegistrationBean<>(new OncePerRequestFilter() {
            @Override
            protected void doFilterInternal(
                    HttpServletRequest request,
                    HttpServletResponse response,
                    FilterChain filterChain) throws ServletException, IOException {
                try {
                    filterChain.doFilter(request, response);
                } finally {
                    for (String name : cacheManager.getCacheNames()) {
                        Cache cache = cacheManager.getCache(name);
                        if (cache instanceof TtlBoundedCache ttlCache) {
                            ttlCache.clearMissGeneration();
                        }
                    }
                }
            }
        });
        registration.setOrder(Ordered.HIGHEST_PRECEDENCE);
        return registration;
    }

    static final class TtlBoundedCache extends AbstractValueAdaptingCache {

        private record CacheEntry(Object value, Instant expiresAt) {}

        private final String name;
        private final Duration ttl;
        private final int maxEntries;
        private final ConcurrentHashMap<Object, CacheEntry> store = new ConcurrentHashMap<>();
        private final AtomicLong clearGeneration = new AtomicLong(0);
        private final ThreadLocal<Long> missGeneration = new ThreadLocal<>();

        TtlBoundedCache(String name, Duration ttl, int maxEntries) {
            super(true);
            this.name = name;
            this.ttl = ttl;
            this.maxEntries = maxEntries;
        }

        @Override
        protected Object lookup(Object key) {
            CacheEntry entry = store.get(key);
            if (entry == null) {
                missGeneration.set(clearGeneration.get());
                return null;
            }
            if (Instant.now().isAfter(entry.expiresAt())) {
                store.remove(key, entry);
                missGeneration.set(clearGeneration.get());
                return null;
            }
            missGeneration.remove();
            return entry.value();
        }

        @Override
        public String getName() {
            return name;
        }

        @Override
        public Object getNativeCache() {
            return store;
        }

        @Override
        @SuppressWarnings("unchecked")
        public <T> T get(Object key, Callable<T> valueLoader) {
            long genBefore = clearGeneration.get();
            Object existing = lookup(key);
            if (existing != null) {
                return (T) fromStoreValue(existing);
            }
            try {
                T loaded = valueLoader.call();
                if (clearGeneration.get() == genBefore) {
                    putUnchecked(key, loaded);
                }
                return loaded;
            } catch (RuntimeException ex) {
                throw ex;
            } catch (Exception ex) {
                throw new Cache.ValueRetrievalException(key, valueLoader, ex);
            } finally {
                missGeneration.remove();
            }
        }

        @Override
        public void put(Object key, Object value) {
            Long capturedGen = missGeneration.get();
            missGeneration.remove();
            if (capturedGen != null && capturedGen != clearGeneration.get()) {
                // Skip repopulation because an after-commit invalidation occurred while this read was in flight.
                return;
            }
            putUnchecked(key, value);
        }

        private void putUnchecked(Object key, Object value) {
            evictExpiredIfNearCapacity();
            store.put(key, new CacheEntry(toStoreValue(value), Instant.now().plus(ttl)));
        }

        @Override
        public void evict(Object key) {
            clearGeneration.incrementAndGet();
            store.remove(key);
        }

        @Override
        public void clear() {
            clearGeneration.incrementAndGet();
            store.clear();
        }

        void clearMissGeneration() {
            missGeneration.remove();
        }

        boolean hasPendingMissGeneration() {
            return missGeneration.get() != null;
        }

        private void evictExpiredIfNearCapacity() {
            if (store.size() < maxEntries) {
                return;
            }
            Instant now = Instant.now();
            Iterator<Map.Entry<Object, CacheEntry>> it = store.entrySet().iterator();
            while (it.hasNext()) {
                Map.Entry<Object, CacheEntry> entry = it.next();
                if (now.isAfter(entry.getValue().expiresAt())) {
                    it.remove();
                }
            }
            if (store.size() >= maxEntries) {
                store.clear();
            }
        }
    }
}
