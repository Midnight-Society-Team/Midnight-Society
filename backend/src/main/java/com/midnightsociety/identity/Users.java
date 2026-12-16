package com.midnightsociety.identity;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface Users extends JpaRepository<User, UUID> {
    Optional<User> findByEmail(String email);
    boolean existsByEmailOrUsername(String email, String username);
    boolean existsByIdAndStatus(UUID id, String status);
}

interface Profiles extends JpaRepository<Profile, UUID> {}

interface Sessions extends JpaRepository<RefreshSession, UUID> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    Optional<RefreshSession> findByTokenHash(String tokenHash);
}
