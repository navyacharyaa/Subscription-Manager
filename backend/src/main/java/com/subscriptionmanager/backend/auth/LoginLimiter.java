package com.subscriptionmanager.backend.auth;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Slows down password guessing. Wrong passwords are counted per email and network address
 * together, so nobody can lock someone else out from another address. A higher limit per address
 * stops one machine from trying many emails.
 *
 * <p>Counts are kept in memory: they reset on restart, and several backend instances would each
 * keep their own.
 */
@Component
public class LoginLimiter {

    /** A null email counts every sign-in from the address. */
    private record Key(String email, String address) {}

    private record Attempts(int count, Instant endsAt) {}

    private final int maxPerEmail;
    private final int maxPerAddress;
    private final Duration window;
    private final Clock clock;
    private final Map<Key, Attempts> attempts = new HashMap<>();
    private Instant nextCleanup;

    @Autowired
    public LoginLimiter(
            @Value("${app.login-limit.per-email:5}") int maxPerEmail,
            @Value("${app.login-limit.per-address:50}") int maxPerAddress,
            @Value("${app.login-limit.window:15m}") Duration window) {
        this(maxPerEmail, maxPerAddress, window, Clock.systemUTC());
    }

    LoginLimiter(int maxPerEmail, int maxPerAddress, Duration window, Clock clock) {
        this.maxPerEmail = maxPerEmail;
        this.maxPerAddress = maxPerAddress;
        this.window = window;
        this.clock = clock;
        this.nextCleanup = clock.instant().plus(window);
    }

    /**
     * Counts an attempt before the password is checked, so sending many at once doesn't get
     * around the limit. Call {@link #succeeded} if the password was right.
     */
    public synchronized void attempt(String email, String address) {
        Instant now = clock.instant();
        if (!now.isBefore(nextCleanup)) {
            attempts.values().removeIf(a -> !now.isBefore(a.endsAt()));
            nextCleanup = now.plus(window);
        }
        Key byEmail = new Key(email, address);
        Key byAddress = new Key(null, address);
        check(byEmail, maxPerEmail, now);
        check(byAddress, maxPerAddress, now);
        count(byEmail, now);
        count(byAddress, now);
    }

    /** Only this sign-in is taken off the address, so one good account can't reset its limit. */
    public synchronized void succeeded(String email, String address) {
        attempts.remove(new Key(email, address));
        attempts.computeIfPresent(
                new Key(null, address),
                (key, a) -> a.count() <= 1 ? null : new Attempts(a.count() - 1, a.endsAt()));
    }

    private void check(Key key, int max, Instant now) {
        Attempts a = attempts.get(key);
        if (a != null && a.count() >= max && now.isBefore(a.endsAt())) {
            throw new TooManyLoginsException(Duration.between(now, a.endsAt()));
        }
    }

    private void count(Key key, Instant now) {
        attempts.merge(
                key,
                new Attempts(1, now.plus(window)),
                (a, first) ->
                        now.isBefore(a.endsAt()) ? new Attempts(a.count() + 1, a.endsAt()) : first);
    }
}
