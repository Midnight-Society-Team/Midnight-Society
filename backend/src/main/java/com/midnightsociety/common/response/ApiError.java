package com.midnightsociety.common.response;

import java.time.Instant;
import java.util.UUID;

public record ApiError(String code, String message, String requestId, Instant timestamp) {
    public static ApiError of(String code, String message) {
        return new ApiError(code, message, UUID.randomUUID().toString(), Instant.now());
    }
}
