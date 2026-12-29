package com.subscriptionmanager.backend.subscription;

import static org.hamcrest.Matchers.endsWith;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.subscriptionmanager.backend.auth.TokenService;
import com.subscriptionmanager.backend.auth.User;
import com.subscriptionmanager.backend.auth.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest
@AutoConfigureMockMvc
class SubscriptionApiTest {

    private static final String NETFLIX =
            """
            {"name": "Netflix", "type": "OTT", "price": 649, "renewalDate": "2026-11-01"}
            """;

    @Autowired private MockMvc mvc;
    @Autowired private SubscriptionRepository repository;
    @Autowired private UserRepository users;
    @Autowired private TokenService tokens;

    private String token;

    @BeforeEach
    void startWithOneUser() {
        repository.deleteAll();
        users.deleteAll();
        token = tokens.issue(users.save(new User("me@example.com", "unused")));
    }

    private ResultActions perform(MockHttpServletRequestBuilder request) throws Exception {
        return mvc.perform(request.header(HttpHeaders.AUTHORIZATION, "Bearer " + token));
    }

    private ResultActions postJson(String json) throws Exception {
        return perform(post("/subscriptions").contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private long createNetflix() throws Exception {
        String body = postJson(NETFLIX).andReturn().getResponse().getContentAsString();
        return Long.parseLong(body.replaceAll(".*\"id\":(\\d+).*", "$1"));
    }

    @Nested
    class Create {

        @Test
        void returns201WithLocationAndTheStoredSubscription() throws Exception {
            postJson(NETFLIX)
                    .andExpect(status().isCreated())
                    .andExpect(header().string(HttpHeaders.LOCATION, endsWith("/subscriptions/" + repository.findAll().getFirst().getId())))
                    .andExpect(jsonPath("$.id").isNumber())
                    .andExpect(jsonPath("$.name").value("Netflix"))
                    .andExpect(jsonPath("$.type").value("OTT"))
                    // A JSON number with 2 decimals, which the frontend reads with Number().
                    .andExpect(jsonPath("$.price").value(649.00))
                    .andExpect(jsonPath("$.renewalDate").value("2026-11-01"))
                    .andExpect(jsonPath("$.billingCycle").value("MONTHLY"))
                    .andExpect(jsonPath("$.status").value("ACTIVE"));
        }

        @Test
        void acceptsAStatus() throws Exception {
            postJson(
                            """
                            {"name": "Hotstar", "price": 299, "status": "PAUSED"}
                            """)
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.status").value("PAUSED"));
        }

        @Test
        void acceptsTheExactPayloadTheFrontendSends() throws Exception {
            // SubscriptionForm sends trimmed strings, a numeric price and null for an empty date.
            postJson(
                            """
                            {"name": "Spotify", "type": "Music", "price": 119.5, "renewalDate": null}
                            """)
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.price").value(119.50))
                    .andExpect(jsonPath("$.renewalDate").value(nullValue()));
        }

        @Test
        void trimsTextAndTreatsAMissingTypeAsUncategorized() throws Exception {
            postJson(
                            """
                            {"name": "  iCloud  ", "price": 75, "billingCycle": "YEARLY"}
                            """)
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.name").value("iCloud"))
                    .andExpect(jsonPath("$.type").value(""))
                    .andExpect(jsonPath("$.billingCycle").value("YEARLY"));
        }

        @Test
        void rejectsInvalidFieldsWithAPerFieldErrorMap() throws Exception {
            postJson(
                            """
                            {"name": "  ", "type": "OTT", "price": -1}
                            """)
                    .andExpect(status().isBadRequest())
                    .andExpect(header().string(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_PROBLEM_JSON_VALUE))
                    .andExpect(jsonPath("$.title").value("Validation failed"))
                    .andExpect(jsonPath("$.errors.name").value("Name is required"))
                    .andExpect(jsonPath("$.errors.price").value("Price can't be negative"));
        }

        @Test
        void rejectsAMissingPriceAndTooManyDecimals() throws Exception {
            postJson("""
                    {"name": "X"}
                    """)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors.price").value("Price is required"));
            postJson("""
                    {"name": "X", "price": 1.999}
                    """)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors.price").value("Price must have at most 2 decimals"));
        }

        @Test
        void rejectsMalformedJsonAndBadDatesOrEnums() throws Exception {
            postJson("{not json").andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.title").value("Malformed request"));
            postJson("""
                    {"name": "X", "price": 1, "renewalDate": "01/11/2026"}
                    """)
                    .andExpect(status().isBadRequest());
            postJson("""
                    {"name": "X", "price": 1, "billingCycle": "WEEKLY"}
                    """)
                    .andExpect(status().isBadRequest());
            postJson("""
                    {"name": "X", "price": 1, "status": "DELETED"}
                    """)
                    .andExpect(status().isBadRequest());
        }
    }

    @Nested
    class Import {

        private ResultActions importJson(String json) throws Exception {
            return perform(
                    post("/subscriptions/import").contentType(MediaType.APPLICATION_JSON).content(json));
        }

        @Test
        void createsAllAndReturnsThemWith201() throws Exception {
            importJson(
                            """
                            [
                              {"name": "Netflix", "type": "OTT", "price": 649},
                              {"name": "Prime", "price": 1499, "billingCycle": "YEARLY", "status": "PAUSED",
                               "renewalDate": "2026-03-01"}
                            ]
                            """)
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$", hasSize(2)))
                    .andExpect(jsonPath("$[0].id").isNumber())
                    .andExpect(jsonPath("$[1].billingCycle").value("YEARLY"))
                    .andExpect(jsonPath("$[1].status").value("PAUSED"));

            perform(get("/subscriptions")).andExpect(jsonPath("$", hasSize(2)));
        }

        @Test
        void savesNothingWhenAnyItemIsInvalid() throws Exception {
            importJson(
                            """
                            [
                              {"name": "Netflix", "price": 649},
                              {"name": "Broken", "price": -5},
                              {"name": "", "price": 1}
                            ]
                            """)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.title").value("Validation failed"))
                    .andExpect(jsonPath("$.errors['[1].price']").value("Price can't be negative"))
                    .andExpect(jsonPath("$.errors['[2].name']").value("Name is required"));

            perform(get("/subscriptions")).andExpect(jsonPath("$", hasSize(0)));
        }

        @Test
        void rejectsAnEmptyList() throws Exception {
            importJson("[]")
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors.items").value("Nothing to import"));
        }

        @Test
        void rejectsMoreThan500() throws Exception {
            String items =
                    String.join(",", java.util.Collections.nCopies(501, "{\"name\": \"X\", \"price\": 1}"));
            importJson("[" + items + "]")
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors.items").value("Import at most 500 subscriptions at a time"));
            perform(get("/subscriptions")).andExpect(jsonPath("$", hasSize(0)));
        }
    }

    @Nested
    class Read {

        @Test
        void listIsEmptyAtFirst() throws Exception {
            perform(get("/subscriptions"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$", hasSize(0)));
        }

        @Test
        void listReturnsSubscriptionsInCreationOrder() throws Exception {
            createNetflix();
            postJson("""
                    {"name": "Spotify", "type": "Music", "price": 119}
                    """);

            perform(get("/subscriptions"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$", hasSize(2)))
                    .andExpect(jsonPath("$[0].name").value("Netflix"))
                    .andExpect(jsonPath("$[1].name").value("Spotify"));
        }

        @Test
        void getOneAnd404ForMissingOrInvalidIds() throws Exception {
            long id = createNetflix();
            perform(get("/subscriptions/{id}", id))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.name").value("Netflix"));

            perform(get("/subscriptions/{id}", id + 1000))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.detail").value("Subscription " + (id + 1000) + " not found"));

            perform(get("/subscriptions/abc")).andExpect(status().isBadRequest());
        }
    }

    @Nested
    class Update {

        @Test
        void replacesAllFields() throws Exception {
            long id = createNetflix();

            perform(put("/subscriptions/{id}", id)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(
                                    """
                                    {"name": "Netflix Premium", "type": "OTT", "price": 7788,
                                     "renewalDate": "2027-01-01", "billingCycle": "YEARLY"}
                                    """))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.id").value(id))
                    .andExpect(jsonPath("$.name").value("Netflix Premium"))
                    .andExpect(jsonPath("$.price").value(7788.00))
                    .andExpect(jsonPath("$.billingCycle").value("YEARLY"));

            perform(get("/subscriptions/{id}", id))
                    .andExpect(jsonPath("$.name").value("Netflix Premium"))
                    .andExpect(jsonPath("$.renewalDate").value("2027-01-01"));
        }

        @Test
        void changesTheStatusAndBackToActiveWhenOmitted() throws Exception {
            long id = createNetflix();
            String cancelled =
                    """
                    {"name": "Netflix", "type": "OTT", "price": 649, "renewalDate": "2026-11-01",
                     "status": "CANCELLED"}
                    """;
            perform(put("/subscriptions/{id}", id)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(cancelled))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("CANCELLED"));
            perform(get("/subscriptions/{id}", id))
                    .andExpect(jsonPath("$.status").value("CANCELLED"));

            // PUT is a full replace, so leaving status out means the default.
            perform(put("/subscriptions/{id}", id)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(NETFLIX))
                    .andExpect(jsonPath("$.status").value("ACTIVE"));
        }

        @Test
        void validatesAndReturns404ForMissing() throws Exception {
            long id = createNetflix();
            perform(put("/subscriptions/{id}", id)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"name": "", "price": 1}
                                    """))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors.name").exists());

            perform(put("/subscriptions/{id}", id + 1000)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(NETFLIX))
                    .andExpect(status().isNotFound());
        }
    }

    @Nested
    class Delete {

        @Test
        void returns204ThenTheSubscriptionIsGone() throws Exception {
            long id = createNetflix();

            perform(delete("/subscriptions/{id}", id)).andExpect(status().isNoContent());
            perform(get("/subscriptions/{id}", id)).andExpect(status().isNotFound());
            perform(delete("/subscriptions/{id}", id)).andExpect(status().isNotFound());
        }
    }

    @Nested
    class Cors {

        @Test
        void allowsTheFrontendOriginIncludingPreflight() throws Exception {
            perform(get("/subscriptions").header(HttpHeaders.ORIGIN, "http://localhost:3000"))
                    .andExpect(status().isOk())
                    .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://localhost:3000"));

            mvc.perform(options("/subscriptions/1")
                            .header(HttpHeaders.ORIGIN, "http://localhost:3000")
                            .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "DELETE")
                            .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "authorization"))
                    .andExpect(status().isOk())
                    .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://localhost:3000"));
        }

        @Test
        void rejectsOtherOrigins() throws Exception {
            mvc.perform(get("/subscriptions").header(HttpHeaders.ORIGIN, "https://evil.example"))
                    .andExpect(status().isForbidden())
                    .andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN));
        }
    }
}
