package com.subscriptionmanager.backend.subscription;

import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class SubscriptionService {

    private final SubscriptionRepository repository;

    public SubscriptionService(SubscriptionRepository repository) {
        this.repository = repository;
    }

    public List<SubscriptionResponse> findAll() {
        return repository.findAll(Sort.by("id")).stream().map(SubscriptionResponse::from).toList();
    }

    public SubscriptionResponse findById(long id) {
        return SubscriptionResponse.from(load(id));
    }

    @Transactional
    public SubscriptionResponse create(SubscriptionRequest request) {
        return SubscriptionResponse.from(repository.save(new Subscription(request)));
    }

    @Transactional
    public SubscriptionResponse update(long id, SubscriptionRequest request) {
        Subscription subscription = load(id);
        subscription.apply(request); // saved on commit by JPA dirty checking
        return SubscriptionResponse.from(subscription);
    }

    @Transactional
    public void delete(long id) {
        repository.delete(load(id));
    }

    private Subscription load(long id) {
        return repository.findById(id).orElseThrow(() -> new SubscriptionNotFoundException(id));
    }
}
