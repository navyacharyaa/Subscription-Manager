package com.subscriptionmanager.backend.auth;

import java.util.UUID;

/** Returned after registering or signing in. Send the token as {@code Authorization: Bearer}. */
public record AuthResponse(String token, UserResponse user) {

    public record UserResponse(UUID id, String email) {}
}
