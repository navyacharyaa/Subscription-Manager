package com.subscriptionmanager.backend.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank(message = "Email is required")
                @Size(max = 254, message = "Email is too long")
                String email,
        @NotBlank(message = "Password is required") String password) {

    @Override
    public String toString() {
        return "LoginRequest[email=" + email + "]"; // keeps the password out of logs
    }
}
