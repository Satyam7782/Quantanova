package edu.mru.quantanova.config;

import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Ensures cache evictions triggered inside database write transactions occur strictly
 * AFTER the database transaction successfully commits, preventing rollback invalidation
 * and mid-transaction stale-read cache repopulation.
 */
@Component
public class AfterCommitCacheInvalidator {

    private final CacheManager cacheManager;

    public AfterCommitCacheInvalidator(CacheManager cacheManager) {
        this.cacheManager = cacheManager;
    }

    public void evictAfterCommit(String... cacheNames) {
        if (cacheNames == null || cacheNames.length == 0) {
            return;
        }
        if (TransactionSynchronizationManager.isSynchronizationActive()
                && TransactionSynchronizationManager.isActualTransactionActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    evictNow(cacheNames);
                }
            });
            return;
        }
        evictNow(cacheNames);
    }

    public void evictNow(String... cacheNames) {
        for (String name : cacheNames) {
            Cache cache = cacheManager.getCache(name);
            if (cache != null) {
                cache.clear();
            }
        }
    }
}
