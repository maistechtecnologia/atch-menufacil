package br.com.menufacil.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.util.StreamUtils;

import javax.sql.DataSource;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;

/**
 * Popula dados de demonstração no boot quando {@code demo.seed.enabled=true}
 * (variável de ambiente {@code DEMO_SEED=true}).
 *
 * <p><b>Por que ApplicationRunner e não Flyway?</b>
 * O schema é criado pelo Hibernate ({@code ddl-auto: update}) que roda DEPOIS
 * do Flyway. Seeds via Flyway falhariam em banco vazio (tabelas ainda não
 * existem). O {@link ApplicationRunner} executa após o contexto estar
 * completamente inicializado — tabelas garantidamente presentes.
 *
 * <p><b>Idempotência:</b> os scripts fazem delete+reinsert no escopo do tenant
 * {@code pizza-express}, então re-executar é seguro — porém desnecessário em
 * ambientes estáveis. Desative {@code DEMO_SEED} após o primeiro boot.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "demo.seed.enabled", havingValue = "true")
public class DemoSeedRunner implements ApplicationRunner {

    private static final String DEMO_TENANT_SLUG = "pizza-express";

    private static final String[] SEED_SCRIPTS = {
            "db/seed/01_demo_catalog.sql",
            "db/seed/02_demo_customers_orders.sql",
            "db/seed/03_demo_engagement.sql"
    };

    private final DataSource dataSource;

    @Override
    public void run(ApplicationArguments args) throws Exception {
        log.info("DEMO_SEED: iniciando seed de dados de demonstração (tenant={}).", DEMO_TENANT_SLUG);

        if (!tenantExists()) {
            log.warn("DEMO_SEED: tenant '{}' não encontrado — pulando seed. "
                    + "Certifique-se de que o tenant foi criado antes de ativar DEMO_SEED.",
                    DEMO_TENANT_SLUG);
            return;
        }

        for (String scriptPath : SEED_SCRIPTS) {
            runScript(scriptPath);
        }

        log.info("DEMO_SEED concluído. Desative DEMO_SEED para não re-semear a cada boot.");
    }

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------

    private boolean tenantExists() throws Exception {
        try (Connection c = dataSource.getConnection();
             Statement st = c.createStatement();
             ResultSet rs = st.executeQuery(
                     "SELECT count(*) FROM tenants WHERE slug = '" + DEMO_TENANT_SLUG + "'")) {
            return rs.next() && rs.getLong(1) > 0;
        }
    }

    private void runScript(String resourcePath) throws Exception {
        log.info("DEMO_SEED: executando '{}'...", resourcePath);
        long start = System.currentTimeMillis();

        ClassPathResource resource = new ClassPathResource(resourcePath);
        String sql;
        try (var is = resource.getInputStream()) {
            sql = StreamUtils.copyToString(is, StandardCharsets.UTF_8);
        }

        try (Connection c = dataSource.getConnection();
             Statement st = c.createStatement()) {
            st.execute(sql);
        } catch (Exception ex) {
            long elapsed = System.currentTimeMillis() - start;
            log.error("DEMO_SEED: falha ao executar '{}' após {}ms — {}: {}",
                    resourcePath, elapsed, ex.getClass().getSimpleName(), ex.getMessage());
            throw ex;
        }

        long elapsed = System.currentTimeMillis() - start;
        log.info("DEMO_SEED: '{}' concluído em {}ms.", resourcePath, elapsed);
    }
}
