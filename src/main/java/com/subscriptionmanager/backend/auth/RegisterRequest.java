package com.subscriptionmanager.backend.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "Email is required")
                @Email(message = "Enter a valid email address")
                @Size(max = 254, message = "Email is too long")
                String email,
        @NotNull(message = "Password is required")
                @Size(min = 8, message = "Password must be at least 8 characters")
                String password) {

    @Override
    public String toString() {
        return "RegisterRequest[email=" + email + "]"; // keeps the password out of logs
    }
}
