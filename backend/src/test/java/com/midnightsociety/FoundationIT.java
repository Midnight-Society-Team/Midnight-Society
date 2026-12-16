package com.midnightsociety;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.testcontainers.postgresql.PostgreSQLContainer;
import tools.jackson.databind.ObjectMapper;

import static org.junit.jupiter.api.Assertions.*;

class FoundationIT {
    private final HttpClient client = HttpClient.newHttpClient();

    @Test
    void migratesPostgresAndRestrictsDocumentation() throws Exception {
        try (var db = new PostgreSQLContainer("postgres:17-alpine").withUsername("midnight")) {
            db.start();
            for (String profile : new String[]{"test", "local", "prod"}) {
                try (var app = SpringApplication.run(MidnightApplication.class,
                        "--identity.secret=" + java.util.UUID.randomUUID(),
                        "--spring.profiles.active=" + profile, "--server.port=0",
                        "--spring.datasource.url=" + db.getJdbcUrl(),
                        "--spring.datasource.username=" + db.getUsername(),
                        "--spring.datasource.password=" + db.getPassword())) {
                    try (var connection = app.getBean(DataSource.class).getConnection();
                         var statement = connection.createStatement();
                         var result = statement.executeQuery(
                                 "select 1 from public.flyway_schema_history where version in ('1','2') and success"
                                 + " and to_regnamespace('midnight') is not null")) {
                        assertTrue(result.next());
                        assertTrue(result.next());
                    }
                    var base = "http://localhost:" + app.getEnvironment().getRequiredProperty("local.server.port");
                    var mapper = app.getBean(ObjectMapper.class);
                    var health = get(base + "/actuator/health");
                    assertEquals(200, health.statusCode());
                    assertEquals("UP", mapper.readTree(health.body()).get("status").asString());
                    var denied = get(base + "/api/v1/private");
                    assertEquals(401, denied.statusCode());
                    assertTrue(mapper.readTree(denied.body()).has("requestId"));
                    int expected = profile.equals("local") ? 200 : 401;
                    assertEquals(expected, get(base + "/v3/api-docs").statusCode());
                    assertEquals(expected, get(base + "/swagger-ui/index.html").statusCode());
                }
            }
        }
    }

    private HttpResponse<String> get(String url) throws Exception {
        return client.send(HttpRequest.newBuilder(URI.create(url)).GET().build(),
                HttpResponse.BodyHandlers.ofString());
    }
}
