package br.com.menufacil.repository;

import br.com.menufacil.domain.models.RevokedRefreshToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.UUID;

@Repository
public interface RevokedRefreshTokenRepository extends JpaRepository<RevokedRefreshToken, UUID> {

    boolean existsByJti(UUID jti);

    /**
     * Purga entradas cuja janela do refresh original ja passou.
     * Chamado pelo {@link br.com.menufacil.service.CleanupWorker} no daily job.
     *
     * @return numero de linhas removidas
     */
    int deleteByExpiresAtBefore(LocalDateTime cutoff);
}
