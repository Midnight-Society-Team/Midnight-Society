package com.midnightsociety.identity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(schema = "midnight", name = "profiles")
class Profile {
    @Id UUID userId;
    String avatarId = "moon";
    Instant createdAt = Instant.now();
    Instant updatedAt = createdAt;
}
