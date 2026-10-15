package com.subscriptionmanager.backend.subscription;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import org.hibernate.annotations.ColumnDefault;

@Entity
public class Subscription {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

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

    // The database default lets ddl-auto add this column to a table that already has rows.
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    @ColumnDefault("'ACTIVE'")
    private SubscriptionStatus status = SubscriptionStatus.ACTIVE;

    protected Subscription() {
        // for JPA
    }

    public Subscription(SubscriptionRequest request) {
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
