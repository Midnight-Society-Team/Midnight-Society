package com.midnightsociety.identity;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import static java.nio.charset.StandardCharsets.UTF_8;

@Configuration(proxyBeanMethods = false)
class AccessTokens {
    private final SecretKeySpec key;
    private final Duration ttl;
    private final JwtEncoder encoder;

    AccessTokens(@Value("${identity.secret}") String secret,
                 @Value("${identity.access-ttl}") Duration ttl, Environment env) {
        byte[] bytes = secret.getBytes(UTF_8);
        if (secret.isBlank() && env.acceptsProfiles(Profiles.of("(local | test) & !prod"))) {
            bytes = new SecureRandom().generateSeed(32);
        } else if (secret.isBlank() || bytes.length < 32) {
            throw new IllegalStateException("JWT_SECRET requires at least 32 bytes");
        }
        key = new SecretKeySpec(bytes, "HmacSHA256");
        encoder = new NimbusJwtEncoder(new ImmutableSecret<>(key));
        this.ttl = ttl;
    }

    String issue(UUID id) {
        var now = Instant.now();
        var claims = JwtClaimsSet.builder().subject(id.toString()).issuedAt(now)
                .expiresAt(now.plus(ttl)).id(UUID.randomUUID().toString()).build();
        return encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();
    }

    @Bean
    JwtDecoder decoder(Users users) {
        var decoder = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
        decoder.setJwtValidator(new JwtTimestampValidator(Duration.ZERO));
        return token -> {
            var jwt = decoder.decode(token);
            if (jwt.getExpiresAt() == null || jwt.getSubject() == null
                    || !jwt.getSubject().matches("[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}")
                    || !users.existsByIdAndStatus(UUID.fromString(jwt.getSubject()), "ACTIVE")) {
                throw new BadJwtException("Invalid access token");
            }
            return jwt;
        };
    }

    @Bean
    BCryptPasswordEncoder passwords() {
        return new BCryptPasswordEncoder();
    }
}
