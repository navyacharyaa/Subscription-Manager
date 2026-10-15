package com.subscriptionmanager.backend.subscription;

import java.math.BigDecimal;
import java.time.LocalDate;

/** JSON shape returned to clients. renewalDate serialises as "YYYY-MM-DD" or null. */
public record SubscriptionResponse(
        Long id,
        String name,
        String type,
        BigDecimal price,
        LocalDate renewalDate,
        BillingCycle billingCycle,
        SubscriptionStatus status) {

    static SubscriptionResponse from(Subscription s) {
        return new SubscriptionResponse(
                s.getId(),
                s.getName(),
                s.getType(),
                s.getPrice(),
                s.getRenewalDate(),
                s.getBillingCycle(),
                s.getStatus());
    }
}
