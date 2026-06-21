package br.com.menufacil.domain.models;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Blacklist de refresh tokens. Toda vez que /auth/refresh roda, o jti do refresh
 * recebido e registrado aqui (rotacao) — o mesmo jti nao pode ser usado de novo.
 *
 * <p>Cross-tenant: nao herda de {@link BaseEntity} porque revogacao independe
 * de tenant context (scheduler/refresh) e nao precisa de soft delete nem version.
 * Linhas sao purgadas pelo {@link br.com.menufacil.service.CleanupWorker} quando
 * {@code expires_at} passa.</p>
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "revoked_refresh_tokens")
public class RevokedRefreshToken {

    /** jti claim do refresh token (UUID). Chave primaria. */
    @Id
    @Column(columnDefinition = "uuid", nullable = false, updatable = false)
    private UUID jti;

    /** Momento em que o refresh original expiraria. Usado pelo cleanup. */
    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    /** Momento em que a revogacao foi registrada (debug/observabilidade). */
    @Column(name = "revoked_at", nullable = false, updatable = false)
    private LocalDateTime revokedAt = LocalDateTime.now();

    public RevokedRefreshToken(UUID jti, LocalDateTime expiresAt) {
        this.jti = jti;
        this.expiresAt = expiresAt;
        this.revokedAt = LocalDateTime.now();
    }
}
