package com.disaster.exception;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.dao.QueryTimeoutException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.CannotGetJdbcConnectionException;

import java.sql.SQLTransientConnectionException;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void returns503ForJdbcConnectionFailure() {
        CannotGetJdbcConnectionException ex = new CannotGetJdbcConnectionException(
                "Connection refused", new SQLTransientConnectionException("Neon endpoint suspended"));
        ResponseEntity<Map<String, String>> res = handler.handleTransientDbFailure(ex);
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, res.getStatusCode());
        assertNotNull(res.getBody().get("error"));
    }

    @Test
    void returns503ForQueryTimeoutOrResourceFailure() {
        ResponseEntity<Map<String, String>> timeoutRes =
                handler.handleTransientDbFailure(new QueryTimeoutException("Statement timed out"));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, timeoutRes.getStatusCode());

        ResponseEntity<Map<String, String>> resourceRes =
                handler.handleTransientDbFailure(new DataAccessResourceFailureException("Pool exhausted"));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, resourceRes.getStatusCode());
    }
}
