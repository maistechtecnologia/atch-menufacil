package br.com.menufacil.config.security;

import br.com.menufacil.config.observability.MdcLoggingFilter;
import br.com.menufacil.config.tenant.TenantFilter;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.FilterType;
import org.springframework.context.annotation.Import;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Sem token válido a API responde 401 (os apps renovam a sessão com /auth/refresh
 * ao receber 401). Autenticado sem permissão continua 403.
 */
@WebMvcTest(
        controllers = SecurityConfigTest.RotaProtegida.class,
        excludeFilters = @ComponentScan.Filter(
                type = FilterType.ASSIGNABLE_TYPE,
                classes = {TenantFilter.class, MdcLoggingFilter.class}))
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, SecurityConfigTest.RotaProtegida.class})
class SecurityConfigTest {

    @RestController
    static class RotaProtegida {
        @GetMapping("/teste-protegido")
        String protegido() {
            return "ok";
        }

        @GetMapping("/super-admin/teste")
        String soSuperAdmin() {
            return "ok";
        }

        @GetMapping({"/actuator/health/liveness", "/actuator/health/readiness", "/actuator/metrics", "/actuator/health"})
        String monitoramento() {
            return "ok";
        }

        /** Fora de /super-admin: quem barra é a anotação, dentro do controller. */
        @GetMapping("/teste-anotacao")
        @PreAuthorize("hasRole('SUPER_ADMIN')")
        String soSuperAdminPorAnotacao() {
            return "ok";
        }
    }

    @Autowired private MockMvc mockMvc;
    @MockBean private JwtService jwtService;

    @Test
    void shouldResponder401SemToken() throws Exception {
        mockMvc.perform(get("/teste-protegido")).andExpect(status().isUnauthorized());
    }

    @Test
    void shouldResponder401ComTokenVencido() throws Exception {
        when(jwtService.isTokenValid("vencido")).thenReturn(false);

        mockMvc.perform(get("/teste-protegido").header("Authorization", "Bearer vencido"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldPassarComTokenValido() throws Exception {
        aceitarToken("valido", "admin");

        mockMvc.perform(get("/teste-protegido").header("Authorization", "Bearer valido"))
                .andExpect(status().isOk());
    }

    @Test
    void shouldResponder403QuandoAutenticadoSemPermissao() throws Exception {
        aceitarToken("valido", "admin");

        mockMvc.perform(get("/super-admin/teste").header("Authorization", "Bearer valido"))
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldResponder403QuandoAAnotacaoRecusa() throws Exception {
        aceitarToken("valido", "admin");

        mockMvc.perform(get("/teste-anotacao").header("Authorization", "Bearer valido"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.statusCode").value(403));
    }

    @Test
    void shouldPassarNaAnotacaoComOPapelCerto() throws Exception {
        aceitarToken("super", "super_admin");

        mockMvc.perform(get("/teste-anotacao").header("Authorization", "Bearer super"))
                .andExpect(status().isOk());
    }

    @Test
    void shouldLiberarApenasAsProbesSemToken() throws Exception {
        mockMvc.perform(get("/actuator/health/liveness")).andExpect(status().isOk());
        mockMvc.perform(get("/actuator/health/readiness")).andExpect(status().isOk());
        mockMvc.perform(get("/actuator/metrics")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/actuator/health")).andExpect(status().isUnauthorized());
    }

    private void aceitarToken(String token, String role) {
        Claims claims = Jwts.claims().subject("usuario-1").add("system_role", role).add("type", "access").build();
        when(jwtService.isTokenValid(token)).thenReturn(true);
        when(jwtService.extractAllClaims(token)).thenReturn(claims);
    }
}
