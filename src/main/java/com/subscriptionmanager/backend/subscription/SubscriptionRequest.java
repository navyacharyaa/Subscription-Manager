package com.subscriptionmanager.backend.subscription;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Body of POST and PUT. Kept separate from the entity so clients can't set the id.
 *
 * <p>{@code type}, {@code renewalDate}, {@code billingCycle} and {@code status} are optional;
 * billing defaults to MONTHLY and status to ACTIVE.
 */
public record SubscriptionRequest(
        @NotBlank(message = "Name is required") @Size(max = 100, message = "Name is too long")
                String name,
        @Size(max = 50, message = "Type is too long") String type,
        @NotNull(message = "Price is required")
                @DecimalMin(value = "0.00", message = "Price can't be negative")
                @Digits(integer = 8, fraction = 2, message = "Price must have at most 2 decimals")
                BigDecimal price,
        LocalDate renewalDate,
        BillingCycle billingCycle,
        SubscriptionStatus status) {}
