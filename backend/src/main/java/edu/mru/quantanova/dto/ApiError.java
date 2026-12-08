package edu.mru.quantanova.dto;

import java.time.Instant;
import java.util.Map;

public record ApiError(
        boolean success,
        String code,
        String message,
        Map<String, String> fieldErrors,
        String correlationId,
        Instant timestamp
) {
    public static ApiError of(String code, String message, Map<String, String> fieldErrors, String correlationId) {
        return new ApiError(false, code, message, fieldErrors, correlationId, Instant.now());
    }
}
