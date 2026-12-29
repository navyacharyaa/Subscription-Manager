package com.subscriptionmanager.backend.auth;

import java.time.Duration;

/** Too many wrong passwords; signing in works again after {@link #getRetryAfter()}. */
public class TooManyLoginsException extends RuntimeException {

    private final Duration retryAfter;

    public TooManyLoginsException(Duration retryAfter) {
        super("Too many sign-in attempts. Try again in " + inMinutes(retryAfter) + ".");
        this.retryAfter = retryAfter;
    }

    public Duration getRetryAfter() {
        return retryAfter;
    }

    private static String inMinutes(Duration wait) {
        long minutes = Math.max(1, wait.plusSeconds(59).toMinutes());
        return minutes == 1 ? "1 minute" : minutes + " minutes";
    }
}
