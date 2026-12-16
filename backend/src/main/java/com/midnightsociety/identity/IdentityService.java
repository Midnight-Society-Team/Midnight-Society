package com.midnightsociety.identity;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static com.midnightsociety.identity.Identity.*;
import static java.nio.charset.StandardCharsets.UTF_8;
import static org.springframework.http.HttpStatus.*;

@Service
@Transactional
class IdentityService {
    private final Users users;
    private final Profiles profiles;
    private final Sessions sessions;
    private final BCryptPasswordEncoder passwords;
    private final AccessTokens access;
    private final Duration lifetime;
    private final SecureRandom random = new SecureRandom();
    private final String dummy;

    IdentityService(Users users, Profiles profiles, Sessions sessions, BCryptPasswordEncoder passwords,
                    AccessTokens access, @Value("${identity.refresh-ttl}") Duration lifetime) {
        this.users = users;
        this.profiles = profiles;
        this.sessions = sessions;
        this.passwords = passwords;
        this.access = access;
        this.lifetime = lifetime;
        dummy = passwords.encode(UUID.randomUUID().toString());
    }

    Tokens register(Register input) {
        if (input.password().getBytes(UTF_8).length > 72) throw new ResponseStatusException(BAD_REQUEST);
        if (users.existsByEmailOrUsername(input.email(), input.username())) throw new ResponseStatusException(CONFLICT);
        var user = new User();
        user.email = input.email();
        user.username = input.username();
        user.passwordHash = passwords.encode(input.password());
        users.saveAndFlush(user);
        var profile = new Profile();
        profile.userId = user.id;
        profiles.save(profile);
        return issue(user);
    }

    Tokens login(Login input) {
        var user = users.findByEmail(input.email()).orElse(null);
        if (input.password().getBytes(UTF_8).length > 72
                || !passwords.matches(input.password(), user == null ? dummy : user.passwordHash)
                || user == null || !user.active()) throw unauthorized();
        return issue(user);
    }

    private Tokens issue(User user) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        var session = new RefreshSession();
        session.userId = user.id;
        session.tokenHash = hash(token);
        session.expiresAt = session.createdAt.plus(lifetime);
        sessions.save(session);
        return new Tokens(access.issue(user.id), token, Me.from(user, profiles.findById(user.id).orElseThrow()));
    }

    private String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    Tokens refresh(Refresh input) {
        var session = sessions.findByTokenHash(hash(input.refreshToken())).orElseThrow(this::unauthorized);
        var now = Instant.now();
        if (session.revokedAt != null || !session.expiresAt.isAfter(now)) throw unauthorized();
        session.revokedAt = now;
        return issue(active(session.userId));
    }

    void logout(Refresh input) {
        sessions.findByTokenHash(hash(input.refreshToken())).filter(s -> s.revokedAt == null)
                .ifPresent(s -> s.revokedAt = Instant.now());
    }

    private ResponseStatusException unauthorized() {
        return new ResponseStatusException(UNAUTHORIZED);
    }

    private User active(UUID id) {
        return users.findById(id).filter(User::active).orElseThrow(this::unauthorized);
    }

    @Transactional(readOnly = true)
    Me me(UUID id) {
        return Me.from(active(id), profiles.findById(id).orElseThrow());
    }

    Me update(UUID id, Patch patch) {
        if (patch.username() == null && patch.avatarId() == null) throw new ResponseStatusException(BAD_REQUEST);
        var user = active(id);
        var profile = profiles.findById(id).orElseThrow();
        if (patch.username() != null) {
            user.username = patch.username();
            user.updatedAt = Instant.now();
        }
        if (patch.avatarId() != null) {
            profile.avatarId = patch.avatarId();
            profile.updatedAt = Instant.now();
        }
        users.flush();
        return Me.from(user, profile);
    }
}
