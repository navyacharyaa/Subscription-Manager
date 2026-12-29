package com.subscriptionmanager.backend.auth;

import org.springframework.http.HttpStatus;

/** A problem with one field that only the service can detect, such as an email already in use. */
public class AuthFieldException extends RuntimeException {

    private final HttpStatus status;
    private final String field;

    public AuthFieldException(HttpStatus status, String field, String message) {
        super(message);
        this.status = status;
        this.field = field;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getField() {
        return field;
    }
}
