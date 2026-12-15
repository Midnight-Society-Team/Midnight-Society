package com.midnightsociety;

import com.midnightsociety.common.exception.ApiExceptionHandler;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.converter.HttpMessageNotReadableException;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;

class ApiErrorTest {
    @Test
    void malformedBodyGetsSafeErrorAndUniqueId() {
        var handler = new ApiExceptionHandler();
        var exception = mock(HttpMessageNotReadableException.class);
        var response = handler.handle(exception);
        var error = response.getBody();
        assertEquals(400, response.getStatusCode().value());
        assertNotNull(error);
        assertEquals("BAD_REQUEST", error.code());
        assertEquals("Bad Request", error.message());
        assertNotNull(error.timestamp());
        UUID.fromString(error.requestId());
        assertNotEquals(error.requestId(), handler.handle(exception).getBody().requestId());
    }
}
