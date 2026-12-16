package com.midnightsociety.identity;

import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static com.midnightsociety.identity.Identity.*;
import static org.springframework.http.HttpStatus.*;

@RestController
@SecurityScheme(name="bearer", type=SecuritySchemeType.HTTP, scheme="bearer", bearerFormat="JWT")
class IdentityController {
    private final IdentityService service;
    private final Map<String,Integer> attempts = new HashMap<>();
    private long minute;

    IdentityController(IdentityService service) {
        this.service = service;
    }

    private synchronized void limit(String address) {
        long current = System.currentTimeMillis() / 60000;
        if (current != minute) {
            attempts.clear();
            minute = current;
        }
        if ((!attempts.containsKey(address) && attempts.size() >= 10000)
                || attempts.merge(address, 1, Integer::sum) > 20) {
            throw new ResponseStatusException(TOO_MANY_REQUESTS);
        }
    }

    @PostMapping("/auth/register")
    @ResponseStatus(CREATED)
    Tokens register(@Valid @RequestBody Register input, HttpServletRequest request) {
        limit(request.getRemoteAddr());
        return service.register(input);
    }

    @PostMapping("/auth/login")
    Tokens login(@Valid @RequestBody Login input, HttpServletRequest request) {
        limit(request.getRemoteAddr());
        return service.login(input);
    }

    @PostMapping("/auth/refresh")
    Tokens refresh(@Valid @RequestBody Refresh input) {
        return service.refresh(input);
    }

    @PostMapping("/auth/logout")
    @ResponseStatus(NO_CONTENT)
    void logout(@Valid @RequestBody Refresh input) {
        service.logout(input);
    }

    @GetMapping("/me")
    @SecurityRequirement(name="bearer")
    Me me(Principal principal) {
        return service.me(UUID.fromString(principal.getName()));
    }

    @PatchMapping("/me")
    @SecurityRequirement(name="bearer")
    Me update(Principal principal, @Valid @RequestBody Patch patch) {
        return service.update(UUID.fromString(principal.getName()), patch);
    }
}
