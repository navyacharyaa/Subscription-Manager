package com.subscriptionmanager.backend.subscription;

public class SubscriptionNotFoundException extends RuntimeException {

    public SubscriptionNotFoundException(long id) {
        super("Subscription " + id + " not found");
    }
}
