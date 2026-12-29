package com.subscriptionmanager.backend.subscription;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.net.URI;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/subscriptions")
@Tag(name = "Subscriptions", description = "Only your own; anyone else's answer 404")
public class SubscriptionController {

    private final SubscriptionService service;

    public SubscriptionController(SubscriptionService service) {
        this.service = service;
    }

    @Operation(summary = "List your subscriptions, oldest first")
    @GetMapping
    public List<SubscriptionResponse> list(@AuthenticationPrincipal Jwt token) {
        return service.findAll(userId(token));
    }

    @Operation(summary = "Get one subscription")
    @GetMapping("/{id}")
    public SubscriptionResponse get(@AuthenticationPrincipal Jwt token, @PathVariable long id) {
        return service.findById(userId(token), id);
    }

    @Operation(summary = "Add a subscription")
    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping
    public ResponseEntity<SubscriptionResponse> create(
            @AuthenticationPrincipal Jwt token, @Valid @RequestBody SubscriptionRequest request) {
        SubscriptionResponse created = service.create(userId(token), request);
        URI location =
                ServletUriComponentsBuilder.fromCurrentRequest()
                        .path("/{id}")
                        .buildAndExpand(created.id())
                        .toUri();
        return ResponseEntity.created(location).body(created);
    }

    /**
     * Creates many subscriptions at once (CSV import). All or nothing: if any item is invalid,
     * none are saved.
     */
    @Operation(summary = "Add up to 500 subscriptions, all or none")
    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/import")
    public ResponseEntity<List<SubscriptionResponse>> importAll(
            @AuthenticationPrincipal Jwt token,
            @RequestBody
                    @NotEmpty(message = "Nothing to import")
                    @Size(max = 500, message = "Import at most 500 subscriptions at a time")
                    List<@Valid SubscriptionRequest> requests) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createAll(userId(token), requests));
    }

    @Operation(summary = "Replace a subscription")
    @PutMapping("/{id}")
    public SubscriptionResponse update(
            @AuthenticationPrincipal Jwt token,
            @PathVariable long id,
            @Valid @RequestBody SubscriptionRequest request) {
        return service.update(userId(token), id, request);
    }

    @Operation(summary = "Delete a subscription")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal Jwt token, @PathVariable long id) {
        service.delete(userId(token), id);
        return ResponseEntity.noContent().build();
    }

    private static UUID userId(Jwt token) {
        return UUID.fromString(token.getSubject());
    }
}
