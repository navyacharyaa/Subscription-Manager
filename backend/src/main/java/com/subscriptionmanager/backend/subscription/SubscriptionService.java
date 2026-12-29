package com.subscriptionmanager.backend.subscription;

import com.subscriptionmanager.backend.auth.User;
import com.subscriptionmanager.backend.auth.UserRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Every method works only on the given user's subscriptions. Someone else's looks the same as a
 * missing one, so ids can't be probed.
 */
@Service
@Transactional(readOnly = true)
public class SubscriptionService {

    private final SubscriptionRepository repository;
    private final UserRepository users;

    public SubscriptionService(SubscriptionRepository repository, UserRepository users) {
        this.repository = repository;
        this.users = users;
    }

    public List<SubscriptionResponse> findAll(UUID userId) {
        return repository.findByOwnerIdOrderById(userId).stream()
                .map(SubscriptionResponse::from)
                .toList();
    }

    public SubscriptionResponse findById(UUID userId, long id) {
        return SubscriptionResponse.from(load(userId, id));
    }

    @Transactional
    public SubscriptionResponse create(UUID userId, SubscriptionRequest request) {
        return SubscriptionResponse.from(
                repository.save(new Subscription(loadUser(userId), request)));
    }

    /** Saves all or none: one transaction, so a failure part-way rolls everything back. */
    @Transactional
    public List<SubscriptionResponse> createAll(UUID userId, List<SubscriptionRequest> requests) {
        User owner = loadUser(userId);
        return repository
                .saveAll(requests.stream().map(r -> new Subscription(owner, r)).toList())
                .stream()
                .map(SubscriptionResponse::from)
                .toList();
    }

    @Transactional
    public SubscriptionResponse update(UUID userId, long id, SubscriptionRequest request) {
        Subscription subscription = load(userId, id);
        subscription.apply(request); // saved on commit by JPA dirty checking
        return SubscriptionResponse.from(subscription);
    }

    @Transactional
    public void delete(UUID userId, long id) {
        repository.delete(load(userId, id));
    }

    private Subscription load(UUID userId, long id) {
        return repository
                .findByIdAndOwnerId(id, userId)
                .orElseThrow(() -> new SubscriptionNotFoundException(id));
    }

    private User loadUser(UUID userId) {
        return users.findById(userId)
                .orElseThrow(() -> new BadCredentialsException("This account no longer exists."));
    }
}
