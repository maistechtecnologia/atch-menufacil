package br.com.menufacil.service;

import br.com.menufacil.config.security.SecurityContextHelper;
import br.com.menufacil.config.tenant.TenantContext;
import br.com.menufacil.domain.models.CashRegister;
import br.com.menufacil.dto.CashRegisterResponse;
import br.com.menufacil.dto.CloseCashRegisterRequest;
import br.com.menufacil.dto.OpenCashRegisterRequest;
import br.com.menufacil.repository.CashRegisterRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Servico do caixa do PDV. Regras:
 * <ul>
 *   <li>Um tenant tem no maximo 1 turno aberto por vez. Tentar abrir
 *       outro = 409 CONFLICT.</li>
 *   <li>{@link #close} so fecha um turno aberto; se nao houver, 404.</li>
 *   <li>Operacoes auditadas pelo userId extraido do JWT (admin/staff).</li>
 * </ul>
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CashRegisterService {

    private final CashRegisterRepository cashRegisterRepository;

    /** Turno aberto do tenant, ou vazio. */
    public Optional<CashRegisterResponse> findCurrent() {
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        return cashRegisterRepository
                .findFirstByTenantIdAndClosedAtIsNullOrderByOpenedAtDesc(tenantId)
                .map(this::toResponse);
    }

    public List<CashRegisterResponse> findHistory() {
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        return cashRegisterRepository.findByTenantIdOrderByOpenedAtDesc(tenantId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public CashRegisterResponse open(OpenCashRegisterRequest request) {
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        UUID userId = requireUserId();

        cashRegisterRepository
                .findFirstByTenantIdAndClosedAtIsNullOrderByOpenedAtDesc(tenantId)
                .ifPresent(existing -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "Ja existe um caixa aberto. Feche o atual antes de abrir um novo.");
                });

        CashRegister cash = new CashRegister();
        cash.setTenantId(tenantId);
        cash.setOpenedBy(userId);
        cash.setOpenedAt(LocalDateTime.now());
        cash.setOpeningBalance(request.getOpeningBalance());

        CashRegister saved = cashRegisterRepository.save(cash);
        log.info("Caixa aberto: {} (saldo inicial {}) no tenant {}",
                saved.getId(), saved.getOpeningBalance(), tenantId);
        return toResponse(saved);
    }

    @Transactional
    public CashRegisterResponse close(CloseCashRegisterRequest request) {
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        UUID userId = requireUserId();

        CashRegister cash = cashRegisterRepository
                .findFirstByTenantIdAndClosedAtIsNullOrderByOpenedAtDesc(tenantId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Nenhum caixa aberto para fechar."));

        cash.setClosedBy(userId);
        cash.setClosedAt(LocalDateTime.now());
        cash.setClosingBalance(request.getClosingBalance());
        cash.setNotes(request.getNotes());

        CashRegister saved = cashRegisterRepository.save(cash);
        log.info("Caixa fechado: {} (saldo final {}) no tenant {}",
                saved.getId(), saved.getClosingBalance(), tenantId);
        return toResponse(saved);
    }

    private UUID requireUserId() {
        return SecurityContextHelper.getCurrentUserId()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "Operacao requer usuario autenticado"));
    }

    private CashRegisterResponse toResponse(CashRegister cash) {
        return CashRegisterResponse.builder()
                .id(cash.getId().toString())
                .openedBy(cash.getOpenedBy() != null ? cash.getOpenedBy().toString() : null)
                .closedBy(cash.getClosedBy() != null ? cash.getClosedBy().toString() : null)
                .openedAt(cash.getOpenedAt())
                .closedAt(cash.getClosedAt())
                .openingBalance(cash.getOpeningBalance())
                .closingBalance(cash.getClosingBalance())
                .notes(cash.getNotes())
                .isOpen(cash.isOpen())
                .build();
    }
}
