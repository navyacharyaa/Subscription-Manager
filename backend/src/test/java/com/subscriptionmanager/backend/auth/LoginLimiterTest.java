package com.subscriptionmanager.backend.auth;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class LoginLimiterTest {

    private static final String ASHA = "asha@example.com";
    private static final String HOME = "10.0.0.1";
    private static final String ELSEWHERE = "10.0.0.2";

    /** Stands still until told to move. */
    private static class TestClock extends Clock {
        private Instant now = Instant.parse("2026-01-01T00:00:00Z");

        void advance(Duration by) {
            now = now.plus(by);
        }

        @Override
        public Instant instant() {
            return now;
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }
    }

    private final TestClock clock = new TestClock();
    private final LoginLimiter limiter = new LoginLimiter(3, 5, Duration.ofMinutes(15), clock);

    private void fail(int times, String email, String address) {
        for (int i = 0; i < times; i++) limiter.attempt(email, address);
    }

    private TooManyLoginsException assertBlocked(String email, String address) {
        return assertThrows(
                TooManyLoginsException.class, () -> limiter.attempt(email, address));
    }

    @Test
    void blocksAfterTheLimitUntilTheWindowEnds() {
        fail(3, ASHA, HOME);
        clock.advance(Duration.ofMinutes(5));
        TooManyLoginsException blocked = assertBlocked(ASHA, HOME);
        assertEquals(Duration.ofMinutes(10), blocked.getRetryAfter());
        assertEquals("Too many sign-in attempts. Try again in 10 minutes.", blocked.getMessage());

        clock.advance(Duration.ofMinutes(10).minusSeconds(1)); // trying again didn't extend it
        assertEquals(
                "Too many sign-in attempts. Try again in 1 minute.",
                assertBlocked(ASHA, HOME).getMessage());
        clock.advance(Duration.ofSeconds(1));
        assertDoesNotThrow(() -> fail(3, ASHA, HOME));
        assertBlocked(ASHA, HOME);
    }

    @Test
    void doesNotLockTheOwnerOutFromAnotherAddress() {
        fail(3, ASHA, ELSEWHERE);
        assertBlocked(ASHA, ELSEWHERE);
        assertDoesNotThrow(() -> limiter.attempt(ASHA, HOME));
    }

    @Test
    void signingInClearsTheCountForThatEmail() {
        fail(3, ASHA, HOME);
        limiter.succeeded(ASHA, HOME);
        assertDoesNotThrow(() -> limiter.attempt(ASHA, HOME));
    }

    @Test
    void limitsOneAddressTryingManyEmails() {
        for (int i = 0; i < 5; i++) limiter.attempt("user" + i + "@example.com", HOME);
        assertBlocked("another@example.com", HOME);
        assertDoesNotThrow(() -> limiter.attempt("another@example.com", ELSEWHERE));
    }

    @Test
    void oneGoodAccountDoesNotResetTheAddress() {
        for (int i = 0; i < 4; i++) limiter.attempt("user" + i + "@example.com", HOME);
        limiter.attempt(ASHA, HOME);
        limiter.succeeded(ASHA, HOME);
        limiter.attempt("user4@example.com", HOME);
        assertBlocked("user5@example.com", HOME);
    }
}
