package com.subscriptionmanager.backend.subscription;

import com.subscriptionmanager.backend.auth.User;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {

    List<Subscription> findByOwnerIdOrderById(UUID ownerId);

    Optional<Subscription> findByIdAndOwnerId(Long id, UUID ownerId);

    /** Gives subscriptions saved before accounts existed to a user. */
    @Modifying
    @Query("update Subscription s set s.owner = :owner where s.owner is null")
    int assignUnownedTo(User owner);
}
