package edu.mru.quantanova.service;

import edu.mru.quantanova.exception.BusinessRuleException;
import java.net.URI;
import java.util.Locale;

/**
 * Validates external URLs and application-relative asset/route paths persisted in content entities,
 * rejecting active or dangerous URI schemes (e.g., javascript:, data:, vbscript:) and protocol-relative URLs.
 */
public final class SafeUrlValidator {

    private SafeUrlValidator() {}

    public static String validateOptionalUrlOrPath(String rawUrl, String fieldLabel) {
        if (rawUrl == null) {
            return null;
        }
        for (int i = 0; i < rawUrl.length(); i++) {
            char ch = rawUrl.charAt(i);
            if (ch <= 0x1F || ch == 0x7F) {
                throw new BusinessRuleException(
                        "INVALID_URL",
                        fieldLabel + " contains prohibited control characters");
            }
        }
        String trimmed = rawUrl.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        if (trimmed.indexOf('\\') >= 0 || trimmed.startsWith("//")) {
            throw new BusinessRuleException(
                    "INVALID_URL",
                    fieldLabel + " must use https://, http://, or a safe application-relative / path");
        }
        if (trimmed.startsWith("/")) {
            validateRelativePath(trimmed, fieldLabel);
            return trimmed;
        }

        String lower = trimmed.toLowerCase(Locale.ROOT);
        if (!lower.startsWith("https://") && !lower.startsWith("http://")) {
            throw new BusinessRuleException(
                    "INVALID_URL",
                    fieldLabel + " must use https://, http://, or a safe application-relative / path");
        }

        URI uri;
        try {
            uri = URI.create(trimmed);
        } catch (IllegalArgumentException ex) {
            throw new BusinessRuleException("INVALID_URL", fieldLabel + " is not a valid URL");
        }

        String scheme = uri.getScheme();
        if ((!"https".equalsIgnoreCase(scheme) && !"http".equalsIgnoreCase(scheme))
                || uri.getHost() == null
                || uri.getHost().isBlank()
                || uri.getRawUserInfo() != null) {
            throw new BusinessRuleException("INVALID_URL", fieldLabel + " must specify a valid HTTP/HTTPS host");
        }
        return trimmed;
    }

    public static String validateRequiredUrlOrPath(String rawUrl, String fieldLabel) {
        String normalized = validateOptionalUrlOrPath(rawUrl, fieldLabel);
        if (normalized == null) {
            throw new BusinessRuleException("INVALID_URL", fieldLabel + " must not be blank");
        }
        return normalized;
    }

    private static void validateRelativePath(String path, String fieldLabel) {
        int queryOrFragment = path.length();
        int qIdx = path.indexOf('?');
        int hIdx = path.indexOf('#');
        if (qIdx >= 0) {
            queryOrFragment = Math.min(queryOrFragment, qIdx);
        }
        if (hIdx >= 0) {
            queryOrFragment = Math.min(queryOrFragment, hIdx);
        }
        String pathOnly = path.substring(0, queryOrFragment);
        if (pathOnly.indexOf(':') >= 0) {
            throw new BusinessRuleException(
                    "INVALID_URL",
                    fieldLabel + " relative path must not contain ':' scheme delimiters");
        }
        for (String segment : pathOnly.split("/")) {
            if ("..".equals(segment)) {
                throw new BusinessRuleException(
                        "INVALID_URL",
                        fieldLabel + " relative path must not contain traversal segments");
            }
        }
    }
}
