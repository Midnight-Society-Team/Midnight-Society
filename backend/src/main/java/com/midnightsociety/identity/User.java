package com.midnightsociety.identity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(schema = "midnight", name = "users")
class User {
    @Id @GeneratedValue UUID id;
    String email;
    String username;
    String passwordHash;
    String status = "ACTIVE";
    Instant createdAt = Instant.now();
    Instant updatedAt = createdAt;

    boolean active() {
        return "ACTIVE".equals(status);
    }
}
