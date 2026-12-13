package edu.mru.quantanova.exception;

import edu.mru.quantanova.dto.ApiError;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.ConstraintViolationException;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import java.util.function.Consumer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.HandlerMapping;
import org.springframework.web.servlet.resource.NoResourceFoundException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private static ResponseEntity<ApiError> errorResponse(HttpStatus status, ApiError body) {
        return errorResponse(status, body, null);
    }

    /**
     * Forces JSON error serialization even when the failed request targeted a binary media path
     * (e.g. Accept: image/png or a preset image Content-Type) and applies no-store on auth denials.
     */
    private static ResponseEntity<ApiError> errorResponse(
            HttpStatus status, ApiError body, Consumer<HttpHeaders> headerCustomizer) {
        RequestAttributes attributes = RequestContextHolder.getRequestAttributes();
        if (attributes instanceof ServletRequestAttributes servletAttributes) {
            servletAttributes.getRequest().removeAttribute(HandlerMapping.PRODUCIBLE_MEDIA_TYPES_ATTRIBUTE);
            HttpServletResponse servletResponse = servletAttributes.getResponse();
            if (servletResponse != null && !servletResponse.isCommitted()) {
                servletResponse.setContentType(MediaType.APPLICATION_JSON_VALUE);
            }
        }

        ResponseEntity.BodyBuilder builder = ResponseEntity.status(status)
                .contentType(MediaType.APPLICATION_JSON);
        if (status == HttpStatus.UNAUTHORIZED || status == HttpStatus.FORBIDDEN) {
            builder.cacheControl(CacheControl.noStore());
        }
        if (headerCustomizer != null) {
            HttpHeaders extra = new HttpHeaders();
            headerCustomizer.accept(extra);
            builder.headers(extra);
        }
        return builder.body(body);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiError> handleValidation(MethodArgumentNotValidException ex) {
        Map<String, String> fieldErrors = new LinkedHashMap<>();
        for (FieldError err : ex.getBindingResult().getFieldErrors()) {
            fieldErrors.put(err.getField(), err.getDefaultMessage());
        }
        return errorResponse(HttpStatus.BAD_REQUEST,
                ApiError.of("VALIDATION_ERROR", "Request validation failed", fieldErrors, UUID.randomUUID().toString()));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiError> handleUnreadableJson(HttpMessageNotReadableException ex) {
        return errorResponse(HttpStatus.BAD_REQUEST,
                ApiError.of("INVALID_PAYLOAD", "Malformed request payload or unsupported enum value", null, UUID.randomUUID().toString()));
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ApiError> handleConstraintViolation(ConstraintViolationException ex) {
        return errorResponse(HttpStatus.BAD_REQUEST,
                ApiError.of("VALIDATION_ERROR", ex.getMessage(), null, UUID.randomUUID().toString()));
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiError> handleNotFound(ResourceNotFoundException ex) {
        return errorResponse(HttpStatus.NOT_FOUND,
                ApiError.of("NOT_FOUND", ex.getMessage(), null, UUID.randomUUID().toString()));
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ApiError> handleMissingStaticResource(NoResourceFoundException ex) {
        return errorResponse(HttpStatus.NOT_FOUND,
                ApiError.of("NOT_FOUND", "Requested resource was not found", null, UUID.randomUUID().toString()));
    }

    @ExceptionHandler(DuplicateResourceException.class)
    public ResponseEntity<ApiError> handleDuplicate(DuplicateResourceException ex) {
        return errorResponse(HttpStatus.CONFLICT,
                ApiError.of("CONFLICT", ex.getMessage(), null, UUID.randomUUID().toString()));
    }

    @ExceptionHandler(BusinessRuleException.class)
    public ResponseEntity<ApiError> handleBusinessRule(BusinessRuleException ex) {
        return errorResponse(HttpStatus.UNPROCESSABLE_ENTITY,
                ApiError.of(ex.getCode(), ex.getMessage(), null, UUID.randomUUID().toString()));
    }

    @ExceptionHandler(RateLimitedException.class)
    public ResponseEntity<ApiError> handleRateLimited(RateLimitedException ex) {
        return errorResponse(HttpStatus.TOO_MANY_REQUESTS,
                ApiError.of("RATE_LIMITED", ex.getMessage(), null, UUID.randomUUID().toString()),
                headers -> headers.set("Retry-After", String.valueOf(ex.getRetryAfterSeconds())));
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ApiError> handleMaxUploadSize(MaxUploadSizeExceededException ex) {
        return errorResponse(HttpStatus.PAYLOAD_TOO_LARGE,
                ApiError.of("FILE_TOO_LARGE", "Uploaded file exceeds maximum permitted size limit", null, UUID.randomUUID().toString()));
    }

    @ExceptionHandler(UnauthorizedException.class)
    public ResponseEntity<ApiError> handleUnauthorized(UnauthorizedException ex) {
        return errorResponse(HttpStatus.UNAUTHORIZED,
                ApiError.of("UNAUTHORIZED", ex.getMessage(), null, UUID.randomUUID().toString()));
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiError> handleAccessDenied(AccessDeniedException ex) {
        return errorResponse(HttpStatus.FORBIDDEN,
                ApiError.of("ACCESS_DENIED", "You do not have permission to perform this action", null, UUID.randomUUID().toString()));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiError> handleDataIntegrity(DataIntegrityViolationException ex) {
        String correlationId = UUID.randomUUID().toString();
        log.warn("Data integrity violation [correlationId={}]", correlationId);
        return errorResponse(HttpStatus.CONFLICT,
                ApiError.of("DATA_CONFLICT", "Operation conflicts with existing records", null, correlationId));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> handleGeneric(Exception ex) {
        String correlationId = UUID.randomUUID().toString();
        log.error("Unhandled exception [correlationId={}]", correlationId, ex);
        return errorResponse(HttpStatus.INTERNAL_SERVER_ERROR,
                ApiError.of("INTERNAL_ERROR", "An unexpected error occurred", null, correlationId));
    }
}
