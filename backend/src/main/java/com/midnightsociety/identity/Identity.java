package com.midnightsociety.identity;

import jakarta.validation.constraints.*;
import java.util.Locale;
import java.util.UUID;

final class Identity {
    static final String NAME = "[a-zA-Z0-9_]{3,24}";

    static String normalize(String email) {
        return email == null ? null : email.strip().toLowerCase(Locale.ROOT);
    }

    record Register(@NotBlank @Email @Size(max=254) @Pattern(regexp="[^ @]+@[^ @]+[.][^ @]+") String email,
                    @NotNull @Pattern(regexp=NAME) String username,
                    @NotBlank @Size(min=8,max=72) String password) {
        Register { email = normalize(email); }
    }
    record Login(@NotBlank @Email @Size(max=254) String email,
                 @NotBlank @Size(max=72) String password) {
        Login { email = normalize(email); }
    }
    record Refresh(@NotBlank @Size(max=128) String refreshToken) {}
    record Patch(@Pattern(regexp=NAME) String username,
                 @Pattern(regexp="moon|wolf|bat") String avatarId) {}
    record Me(UUID userId, String email, String username, String avatarId) {
        static Me from(User user, Profile profile) {
            return new Me(user.id, user.email, user.username, profile.avatarId);
        }
    }
    record Tokens(String accessToken, String refreshToken, Me user) {}
}
