package edu.mru.quantanova.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import org.junit.jupiter.api.Test;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.support.SimpleCacheManager;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class CacheConfigTest {

    @Test
    void cleanupFilterClearsMissGenerationThreadLocalWhenRequestThrows() {
        CacheConfig config = new CacheConfig();
        CacheManager manager = config.cacheManager();
        ((SimpleCacheManager) manager).afterPropertiesSet();
        var registration = config.cacheMissThreadLocalCleanupFilter(manager);
        CacheConfig.TtlBoundedCache domainsCache =
                (CacheConfig.TtlBoundedCache) manager.getCache(CacheConfig.CACHE_DOMAINS);

        FilterChain throwingChain = (req, res) -> {
            assertNull(domainsCache.lookup("missing-key"));
            assertTrue(domainsCache.hasPendingMissGeneration());
            throw new ServletException("Simulated downstream failure before put()");
        };

        assertThrows(ServletException.class, () -> registration.getFilter().doFilter(
                new MockHttpServletRequest("GET", "/api/v1/domains"),
                new MockHttpServletResponse(),
                throwingChain));

        assertFalse(domainsCache.hasPendingMissGeneration(),
                "Servlet cleanup filter must remove missGeneration ThreadLocal even after exceptions");

        Cache cache = manager.getCache(CacheConfig.CACHE_DOMAINS);
        cache.put("after-cleanup", "fresh-value");
        assertEquals("fresh-value", cache.get("after-cleanup", String.class));
    }
}
