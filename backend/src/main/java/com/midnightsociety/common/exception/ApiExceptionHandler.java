package com.midnightsociety.common.exception;

import com.midnightsociety.common.response.ApiError;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.http.converter.HttpMessageNotReadableException;

@RestControllerAdvice
public class ApiExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> handle(Exception exception) {
        HttpStatus status = HttpStatus.INTERNAL_SERVER_ERROR;
        if (exception instanceof org.springframework.dao.DataIntegrityViolationException) {
            status = HttpStatus.CONFLICT;
        } else if (exception instanceof ErrorResponse error) {
            status = HttpStatus.valueOf(error.getStatusCode().value());
        } else if (exception instanceof HttpMessageNotReadableException) {
            status = HttpStatus.BAD_REQUEST;
        }
        ApiError body = ApiError.of(status.name(), status.getReasonPhrase());
        if (status.is5xxServerError()) {
            log.error("Request failed [{}] {}", body.requestId(), exception.getClass().getSimpleName());
        }
        return ResponseEntity.status(status).body(body);
    }
}
