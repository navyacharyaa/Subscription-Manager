package com.subscriptionmanager.backend.subscription;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.net.URI;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/subscriptions")
public class SubscriptionController {

    private final SubscriptionService service;

    public SubscriptionController(SubscriptionService service) {
        this.service = service;
    }

    @GetMapping
    public List<SubscriptionResponse> list() {
        return service.findAll();
    }

    @GetMapping("/{id}")
    public SubscriptionResponse get(@PathVariable long id) {
        return service.findById(id);
    }

    @PostMapping
    public ResponseEntity<SubscriptionResponse> create(
            @Valid @RequestBody SubscriptionRequest request) {
        SubscriptionResponse created = service.create(request);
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
    @PostMapping("/import")
    public ResponseEntity<List<SubscriptionResponse>> importAll(
            @RequestBody
                    @NotEmpty(message = "Nothing to import")
                    @Size(max = 500, message = "Import at most 500 subscriptions at a time")
                    List<@Valid SubscriptionRequest> requests) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createAll(requests));
    }

    @PutMapping("/{id}")
    public SubscriptionResponse update(
            @PathVariable long id, @Valid @RequestBody SubscriptionRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
