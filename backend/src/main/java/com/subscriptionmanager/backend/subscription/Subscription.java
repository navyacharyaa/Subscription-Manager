package com.subscriptionmanager.backend.subscription;

import com.subscriptionmanager.backend.auth.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;

@Entity
public class Subscription {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Whose subscription this is. Null only for rows saved before accounts existed; the first
     * account created takes those over.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id")
    private User owner;

    @Column(nullable = false, length = 100)
    private String name;

    /** Free-text category such as "OTT" or "Music"; empty means uncategorized. */
    @Column(nullable = false, length = 50)
    private String type = "";

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    /**
     * A renewal date (null when unknown). It may be in the past: clients move it forward by whole
     * billing periods to find the next renewal, so it doesn't need updating every cycle.
     */
    private LocalDate renewalDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private BillingCycle billingCycle = BillingCycle.MONTHLY;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private SubscriptionStatus status = SubscriptionStatus.ACTIVE;

    protected Subscription() {
        // for JPA
    }

    public Subscription(User owner, SubscriptionRequest request) {
        this.owner = owner;
        apply(request);
    }

    /** Copies every field from the request (a full replace, as PUT expects). */
    public final void apply(SubscriptionRequest request) {
        this.name = request.name().trim();
        this.type = request.type() == null ? "" : request.type().trim();
        // Validation allows at most 2 decimals, so this never rounds; it just makes 199 → 199.00,
        // matching what the column stores, so responses look the same before and after a reload.
        this.price = request.price().setScale(2, RoundingMode.UNNECESSARY);
        this.renewalDate = request.renewalDate();
        this.billingCycle =
                request.billingCycle() == null ? BillingCycle.MONTHLY : request.billingCycle();
        this.status = request.status() == null ? SubscriptionStatus.ACTIVE : request.status();
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getType() {
        return type;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public LocalDate getRenewalDate() {
        return renewalDate;
    }

    public BillingCycle getBillingCycle() {
        return billingCycle;
    }

    public SubscriptionStatus getStatus() {
        return status;
    }
}
