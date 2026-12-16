package com.midnightsociety.identity;

import com.midnightsociety.MidnightApplication;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.*;
import org.springframework.boot.SpringApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.testcontainers.postgresql.PostgreSQLContainer;
import tools.jackson.databind.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class IdentityIT {
    final PostgreSQLContainer db = new PostgreSQLContainer("postgres:17-alpine");
    final HttpClient client = HttpClient.newHttpClient();
    final ObjectMapper json = new ObjectMapper();
    ConfigurableApplicationContext app;
    JdbcTemplate sql;
    String base;
    final String password = UUID.randomUUID().toString();

    @BeforeAll void start() {
        db.start();
        app = SpringApplication.run(MidnightApplication.class, "--spring.profiles.active=test",
                "--spring.datasource.url=" + db.getJdbcUrl(), "--spring.datasource.username=" + db.getUsername(),
                "--spring.datasource.password=" + db.getPassword());
        sql = app.getBean(JdbcTemplate.class);
        base = "http://localhost:" + app.getEnvironment().getProperty("local.server.port") + "/api/v1/";
    }

    @AfterAll void stop() {
        if (app != null) app.close();
        db.stop();
    }

    HttpResponse<String> send(String path, String bearer, Map<String,String> body) throws Exception {
        var builder = HttpRequest.newBuilder(URI.create(base + path));
        if (bearer != null) builder.header("Authorization", "Bearer " + bearer);
        if (body != null) builder.header("Content-Type","application/json")
                .method(path.equals("me") ? "PATCH" : "POST", HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body)));
        return client.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    JsonNode check(int expected, String path, String bearer, Map<String,String> body) throws Exception {
        var response = send(path, bearer, body);
        assertEquals(expected, response.statusCode());
        assertFalse(response.body().contains("Hash"));
        return json.readTree(response.body());
    }

    JsonNode register(String name) throws Exception {
        return check(201,"auth/register",null,Map.of("username",name,"email",name+"@TEST.org ","password",password));
    }

    @Test void credentials() throws Exception {
        var user = register("alice").get("user");
        assertEquals("alice@test.org",user.get("email").asString());
        var hash = sql.queryForObject("select password_hash from midnight.users where username='alice'",String.class);
        assertTrue(new BCryptPasswordEncoder().matches(password,hash));
        var login = Map.of("email","alice@test.org","password",password);
        check(200,"auth/login",null,login);
        check(401,"auth/login",null,Map.of("email","alice@test.org","password","incorrect"));
        sql.update("update midnight.users set status='DISABLED' where username='alice'");
        check(401,"auth/login",null,login);
        check(409,"auth/register",null,Map.of("username","other","email","Alice@test.org","password",password));
        check(409,"auth/register",null,Map.of("username","alice","email","other@test.org","password",password));
        check(400,"auth/register",null,Map.of("username","other","email","invalid","password",password));
        check(400,"auth/register",null,Map.of("username","other","email","other@test.org","password","short"));
    }

    @Test void ownerOnly() throws Exception {
        var other = register("second");
        var access = register("first").get("accessToken").asString();
        check(401,"me",null,null);
        check(401,"me","broken",null);
        check(401,"me",access+"abc",null);
        check(401,"me",null,Map.of("username","third"));
        check(409,"me",access,Map.of("username","second"));
        check(200,"me",access,Map.of("username","third","avatarId","bat","userId",other.get("user").get("userId").asString()));
        assertEquals("third",check(200,"me",access,null).get("username").asString());
        assertEquals("second",check(200,"me",other.get("accessToken").asString(),null).get("username").asString());
    }

    @Test void rotation() throws Exception {
        var token = register("rotate").get("refreshToken").asString();
        var body = Map.of("refreshToken",token);
        assertEquals(0,sql.queryForObject("select count(*) from midnight.refresh_sessions where token_hash=?",Integer.class,token));
        try (var pool = Executors.newFixedThreadPool(2)) {
            var barrier = new CyclicBarrier(2);
            Callable<HttpResponse<String>> task = () -> {
                barrier.await();
                return send("auth/refresh",null,body);
            };
            var a = pool.submit(task);
            var b = pool.submit(task);
            assertEquals(Set.of(200,401),Set.of(a.get().statusCode(),b.get().statusCode()));
            var next = json.readTree((a.get().statusCode()==200?a:b).get().body());
            check(401,"auth/refresh",null,body);
            var rotated = Map.of("refreshToken",next.get("refreshToken").asString());
            assertEquals(204,send("auth/logout",null,rotated).statusCode());
            check(401,"auth/refresh",null,rotated);
            check(200,"me",next.get("accessToken").asString(),null);
        }
    }

    @Test void expiredRefresh() throws Exception {
        var token = register("expired").get("refreshToken").asString();
        sql.update("update midnight.refresh_sessions set expires_at=now() where user_id=(select id from midnight.users where username='expired')");
        check(401,"auth/refresh",null,Map.of("refreshToken",token));
    }

    @Test void expiredJwt() throws Exception {
        var tokens = new AccessTokens(UUID.randomUUID().toString(),Duration.ofSeconds(1),app.getEnvironment());
        var users = mock(Users.class);
        var jwt = tokens.issue(UUID.randomUUID());
        Thread.sleep(1100);
        assertThrows(BadJwtException.class, () -> tokens.decoder(users).decode(jwt));
        verifyNoInteractions(users);
    }
}
