package com.subscriptionmanager.backend.auth;

import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.subscriptionmanager.backend.subscription.SubscriptionRepository;
import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest
@AutoConfigureMockMvc
class AuthApiTest {

    private static final String PASSWORD = "correct horse";
    private static final String NETFLIX = "{\"name\": \"Netflix\", \"price\": 649}";

    @Autowired private MockMvc mvc;
    @Autowired private UserRepository users;
    @Autowired private SubscriptionRepository subscriptions;
    @Autowired private JwtEncoder encoder;
    @Autowired private JdbcTemplate jdbc;

    @BeforeEach
    void clearDatabase() {
        subscriptions.deleteAll();
        users.deleteAll();
    }

    private ResultActions send(String path, String email, String password) throws Exception {
        String body = "{\"email\": \"%s\", \"password\": \"%s\"}".formatted(email, password);
        return mvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private String register(String email) throws Exception {
        return token(send("/auth/register", email, PASSWORD).andExpect(status().isCreated()));
    }

    private static String token(ResultActions result) throws Exception {
        return JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$.token");
    }

    private ResultActions as(String token, MockHttpServletRequestBuilder request) throws Exception {
        return mvc.perform(request.header("Authorization", "Bearer " + token));
    }

    @Test
    void registersThenSignsInIgnoringEmailCase() throws Exception {
        send("/auth/register", "Asha@Example.com", PASSWORD)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.email").value("asha@example.com"))
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist());
        assertNotEquals(PASSWORD, users.findAll().getFirst().getPasswordHash());

        String token =
                token(send("/auth/login", "ASHA@example.com", PASSWORD).andExpect(status().isOk()));
        as(token, get("/subscriptions")).andExpect(status().isOk());
    }

    @Test
    void rejectsAWrongPasswordAndAnUnknownEmailTheSameWay() throws Exception {
        register("asha@example.com");
        String wrong =
                send("/auth/login", "asha@example.com", "not the password")
                        .andExpect(status().isUnauthorized())
                        .andExpect(jsonPath("$.detail").value("Wrong email or password."))
                        .andReturn().getResponse().getContentAsString();
        send("/auth/login", "nobody@example.com", PASSWORD)
                .andExpect(status().isUnauthorized())
                .andExpect(content().string(wrong));
    }

    @Test
    void limitsWrongPasswordsPerEmailAndAddress() throws Exception {
        register("limited@example.com");
        for (int i = 0; i < 5; i++) {
            sendFrom("10.0.0.1", "wrong password").andExpect(status().isUnauthorized());
        }
        // Even the right password has to wait now.
        sendFrom("10.0.0.1", PASSWORD)
                .andExpect(status().isTooManyRequests())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(header().exists("Retry-After"))
                .andExpect(jsonPath("$.detail")
                        .value("Too many sign-in attempts. Try again in 15 minutes."));
        // Someone guessing from elsewhere doesn't lock the owner out.
        sendFrom("10.0.0.2", PASSWORD).andExpect(status().isOk());
    }

    private ResultActions sendFrom(String address, String password) throws Exception {
        return mvc.perform(post("/auth/login")
                .with(request -> {
                    request.setRemoteAddr(address);
                    return request;
                })
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\": \"limited@example.com\", \"password\": \"%s\"}"
                        .formatted(password)));
    }

    @Test
    void validatesNewAccounts() throws Exception {
        send("/auth/register", "not-an-email", "short")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.email").value("Enter a valid email address"))
                .andExpect(jsonPath("$.errors.password").value("Password must be at least 8 characters"));
        send("/auth/register", "asha@example.com", "é".repeat(40)) // 80 bytes
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.password").value("Password is too long"));

        register("asha@example.com");
        send("/auth/register", "ASHA@example.com", PASSWORD)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errors.email").value("An account with this email already exists"));
    }

    @Test
    void healthCheckIsPublicAndShowsNoDetails() throws Exception {
        mvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.components").doesNotExist());
        mvc.perform(get("/actuator")).andExpect(status().isUnauthorized());
    }

    @Test
    void needsAValidToken() throws Exception {
        String token = register("asha@example.com");
        mvc.perform(get("/subscriptions"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value("Sign in to continue."));
        String[] parts = token.split("\\.");
        as(parts[0] + "." + parts[1] + "." + "A".repeat(43), get("/subscriptions"))
                .andExpect(status().isUnauthorized());

        String expired =
                encoder.encode(JwtEncoderParameters.from(
                                JwsHeader.with(MacAlgorithm.HS256).build(),
                                JwtClaimsSet.builder()
                                        .issuer(JwtConfig.ISSUER)
                                        .subject(users.findAll().getFirst().getId().toString())
                                        .issuedAt(Instant.now().minus(Duration.ofHours(2)))
                                        .expiresAt(Instant.now().minus(Duration.ofHours(1)))
                                        .build()))
                        .getTokenValue();
        as(expired, get("/subscriptions")).andExpect(status().isUnauthorized());
    }

    @Test
    void eachUserSeesAndChangesOnlyTheirOwn() throws Exception {
        String asha = register("asha@example.com");
        String ravi = register("ravi@example.com");
        String created =
                as(asha, post("/subscriptions").contentType(MediaType.APPLICATION_JSON).content(NETFLIX))
                        .andExpect(status().isCreated())
                        .andReturn().getResponse().getContentAsString();
        int id = JsonPath.read(created, "$.id");

        as(ravi, get("/subscriptions")).andExpect(jsonPath("$", hasSize(0)));
        as(ravi, get("/subscriptions/{id}", id)).andExpect(status().isNotFound());
        as(ravi, put("/subscriptions/{id}", id).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"Hacked\", \"price\": 1}"))
                .andExpect(status().isNotFound());
        as(ravi, delete("/subscriptions/{id}", id)).andExpect(status().isNotFound());
        as(ravi, post("/subscriptions/import").contentType(MediaType.APPLICATION_JSON)
                        .content("[{\"name\": \"Spotify\", \"price\": 119}]"))
                .andExpect(status().isCreated());

        as(asha, get("/subscriptions"))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].name").value("Netflix"));
        as(ravi, get("/subscriptions"))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].name").value("Spotify"));
    }

    @Test
    void theFirstAccountTakesOverSubscriptionsSavedBeforeAccountsExisted() throws Exception {
        assertEquals(1, jdbc.update(
                "insert into subscription (name, type, price, billing_cycle, status)"
                        + " values ('Old', '', 10, 'MONTHLY', 'ACTIVE')"));

        String first = register("asha@example.com");
        String second = register("ravi@example.com");

        as(first, get("/subscriptions")).andExpect(jsonPath("$[0].name").value("Old"));
        as(second, get("/subscriptions")).andExpect(jsonPath("$", hasSize(0)));
    }
}
