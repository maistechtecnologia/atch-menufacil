package br.com.menufacil.controller;

import br.com.menufacil.config.tenant.TenantContext;
import br.com.menufacil.dto.WalletResponse;
import br.com.menufacil.dto.WalletTransactionResponse;
import br.com.menufacil.service.WalletService;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class WalletControllerTest {

    @Mock private WalletService walletService;

    @InjectMocks
    private WalletController walletController;

    private UUID tenantId;
    private UUID customerId;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        tenantId = UUID.randomUUID();
        customerId = UUID.randomUUID();
        TenantContext.setCurrentTenant("tenant-slug", tenantId.toString());
    }

    @AfterEach
    void tearDown() {
        TenantContext.clear();
        SecurityContextHolder.clearContext();
    }

    /**
     * Coloca um Authentication mockado no SecurityContext cujo {@code getDetails()}
     * retorna Claims com o customerId informado. Espelha o que o
     * {@code JwtAuthenticationFilter} faz em producao.
     */
    private void authenticateAsCustomer(UUID customerId) {
        Claims claims = mock(Claims.class);
        when(claims.get("customerId", String.class)).thenReturn(customerId.toString());
        when(claims.get("type", String.class)).thenReturn("customer");

        var auth = new UsernamePasswordAuthenticationToken(
                "customer@example.com",
                "token",
                List.of(new SimpleGrantedAuthority("ROLE_CUSTOMER")));
        auth.setDetails(claims);
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    @Test
    void shouldRetornarMeuSaldo() {
        // Arrange
        authenticateAsCustomer(customerId);
        WalletResponse expected = WalletResponse.builder()
                .id(UUID.randomUUID().toString())
                .customerId(customerId.toString())
                .balance(new BigDecimal("150.00"))
                .build();
        when(walletService.getBalance(customerId, tenantId)).thenReturn(expected);

        // Act
        ResponseEntity<WalletResponse> response = walletController.getMyBalance();

        // Assert
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().getBalance()).isEqualByComparingTo("150.00");
        assertThat(response.getBody().getCustomerId()).isEqualTo(customerId.toString());
    }

    @Test
    void shouldListarMinhasTransacoes() {
        // Arrange
        authenticateAsCustomer(customerId);
        WalletTransactionResponse tx = WalletTransactionResponse.builder()
                .id(UUID.randomUUID().toString())
                .type("credit")
                .amount(new BigDecimal("20.00"))
                .description("Bônus de boas-vindas")
                .build();
        when(walletService.getTransactions(customerId, tenantId)).thenReturn(List.of(tx));

        // Act
        ResponseEntity<List<WalletTransactionResponse>> response = walletController.getMyTransactions();

        // Assert
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).hasSize(1);
        assertThat(response.getBody().get(0).getType()).isEqualTo("credit");
        assertThat(response.getBody().get(0).getAmount()).isEqualByComparingTo("20.00");
    }

    @Test
    void shouldRetornarUnauthorizedNoSaldoQuandoSemJwt() {
        // Act + Assert
        assertThatThrownBy(() -> walletController.getMyBalance())
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("Cliente não autenticado");
    }

    @Test
    void shouldRetornarUnauthorizedNasTransacoesQuandoSemJwt() {
        // Act + Assert
        assertThatThrownBy(() -> walletController.getMyTransactions())
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("Cliente não autenticado");
    }
}
