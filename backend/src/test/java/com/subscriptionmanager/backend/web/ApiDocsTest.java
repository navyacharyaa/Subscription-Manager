package com.subscriptionmanager.backend.web;

import static org.hamcrest.Matchers.hasKey;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class ApiDocsTest {

    @Autowired private MockMvc mvc;

    @Test
    void thePageOpensWithoutSigningIn() throws Exception {
        mvc.perform(get("/swagger-ui.html"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/swagger-ui/index.html"));
        mvc.perform(get("/swagger-ui/index.html")).andExpect(status().isOk());
    }

    @Test
    void describesEveryRequestAndWhichOnesNeedAToken() throws Exception {
        String list = "$.paths['/subscriptions'].get";
        mvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paths.length()").value(5))
                .andExpect(jsonPath("$.paths", hasKey("/auth/login")))
                .andExpect(jsonPath("$.paths", hasKey("/subscriptions/import")))
                .andExpect(jsonPath("$.security[0]", hasKey("token")))
                .andExpect(jsonPath("$.paths['/auth/login'].post.security", hasSize(0)))
                .andExpect(jsonPath("$.paths['/auth/login'].post.responses", hasKey("429")))
                .andExpect(jsonPath(list + ".security").doesNotExist())
                // The signed-in user comes from the token, not from a parameter.
                .andExpect(jsonPath(list + ".parameters").doesNotExist());
    }
}
