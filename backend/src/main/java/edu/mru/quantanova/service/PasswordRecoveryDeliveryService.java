package edu.mru.quantanova.service;

import edu.mru.quantanova.entity.User;
import java.time.Instant;

/**
 * Abstraction for approved outbound password-recovery delivery.
 * Implementations must never log or expose raw recovery tokens.
 */
public interface PasswordRecoveryDeliveryService {

    /**
     * Attempts to deliver an expiring reset token to the user's verified email.
     *
     * @return true if dispatched over an approved delivery channel; false when disabled/unconfigured.
     */
    boolean deliverResetToken(User user, String rawToken, Instant expiresAt);
}
