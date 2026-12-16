package com.midnightsociety.identity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(schema = "midnight", name = "refresh_sessions")
class RefreshSession {
    @Id @GeneratedValue UUID id;
    UUID userId;
    String tokenHash;
    Instant expiresAt;
    Instant revokedAt;
    Instant createdAt = Instant.now();
}
