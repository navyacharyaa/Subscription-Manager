package com.subscriptionmanager.backend.auth;

import com.subscriptionmanager.backend.subscription.SubscriptionRepository;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final int BCRYPT_MAX_BYTES = 72;

    private final UserRepository users;
    private final SubscriptionRepository subscriptions;
    private final PasswordEncoder passwords;
    private final TokenService tokens;
    private final String unknownUserHash;

    public AuthService(
            UserRepository users,
            SubscriptionRepository subscriptions,
            PasswordEncoder passwords,
            TokenService tokens) {
        this.users = users;
        this.subscriptions = subscriptions;
        this.passwords = passwords;
        this.tokens = tokens;
        this.unknownUserHash = passwords.encode("no such user");
    }

    /**
     * Creates an account. The very first one also takes over subscriptions saved before accounts
     * existed, so upgrading doesn't lose them.
     */
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = normalize(request.email());
        if (request.password().getBytes(StandardCharsets.UTF_8).length > BCRYPT_MAX_BYTES) {
            throw new AuthFieldException(HttpStatus.BAD_REQUEST, "password", "Password is too long");
        }
        if (users.existsByEmail(email)) throw emailTaken();

        boolean first = users.count() == 0;
        User user;
        try {
            user = users.saveAndFlush(new User(email, passwords.encode(request.password())));
        } catch (DataIntegrityViolationException e) {
            throw emailTaken(); // the same email was registered at the same moment
        }
        if (first) subscriptions.assignUnownedTo(user);
        return respond(user);
    }

    public AuthResponse login(LoginRequest request) {
        User user = users.findByEmail(normalize(request.email())).orElse(null);
        // Check a password either way, so response times don't reveal which emails have accounts.
        String hash = user == null ? unknownUserHash : user.getPasswordHash();
        if (!passwords.matches(request.password(), hash) || user == null) {
            throw new BadCredentialsException("Wrong email or password.");
        }
        return respond(user);
    }

    private AuthResponse respond(User user) {
        return new AuthResponse(
                tokens.issue(user), new AuthResponse.UserResponse(user.getId(), user.getEmail()));
    }

    private static AuthFieldException emailTaken() {
        return new AuthFieldException(
                HttpStatus.CONFLICT, "email", "An account with this email already exists");
    }

    private static String normalize(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
