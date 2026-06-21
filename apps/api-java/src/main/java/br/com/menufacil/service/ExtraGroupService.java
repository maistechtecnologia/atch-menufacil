package br.com.menufacil.service;

import br.com.menufacil.config.tenant.TenantContext;
import br.com.menufacil.domain.models.Extra;
import br.com.menufacil.domain.models.ExtraGroup;
import br.com.menufacil.dto.ExtraGroupRequest;
import br.com.menufacil.dto.ExtraGroupResponse;
import br.com.menufacil.repository.ExtraGroupRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ExtraGroupService {

    private final ExtraGroupRepository extraGroupRepository;

    public List<ExtraGroupResponse> findAll() {
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        return extraGroupRepository.findByTenantIdOrderByNameAsc(tenantId).stream()
                .map(this::toResponse)
                .toList();
    }

    public ExtraGroupResponse findById(UUID id) {
        return toResponse(loadOrThrow(id));
    }

    @Transactional
    public ExtraGroupResponse create(ExtraGroupRequest request) {
        UUID tenantId = TenantContext.getRequiredTenantUUID();

        ExtraGroup group = new ExtraGroup();
        group.setTenantId(tenantId);
        applyFromRequest(group, request);

        ExtraGroup saved = extraGroupRepository.save(group);
        log.info("ExtraGroup criado: {} ({} extras) no tenant {}",
                saved.getId(), saved.getExtras().size(), tenantId);
        return toResponse(saved);
    }

    @Transactional
    public ExtraGroupResponse update(UUID id, ExtraGroupRequest request) {
        ExtraGroup group = loadOrThrow(id);
        // Limpa coleção primeiro pra que orphanRemoval + cascade ALL reconstrua do zero.
        group.getExtras().clear();
        applyFromRequest(group, request);

        ExtraGroup saved = extraGroupRepository.save(group);
        log.info("ExtraGroup atualizado: {} ({} extras)", saved.getId(), saved.getExtras().size());
        return toResponse(saved);
    }

    @Transactional
    public void delete(UUID id) {
        ExtraGroup group = loadOrThrow(id);
        extraGroupRepository.delete(group);
        log.info("ExtraGroup deletado: {}", id);
    }

    // -------------------------------------------------------------------------

    private ExtraGroup loadOrThrow(UUID id) {
        UUID tenantId = TenantContext.getRequiredTenantUUID();
        ExtraGroup group = extraGroupRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Grupo de extras nao encontrado"));
        if (!tenantId.equals(group.getTenantId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acesso negado a este recurso");
        }
        return group;
    }

    private void applyFromRequest(ExtraGroup group, ExtraGroupRequest request) {
        group.setName(request.getName());
        group.setMinSelect(Math.max(0, request.getMinSelect()));
        group.setMaxSelect(Math.max(1, request.getMaxSelect()));
        group.setRequired(request.isRequired());

        UUID tenantId = group.getTenantId();
        int order = 0;
        for (ExtraGroupRequest.ExtraItem item : request.getExtras()) {
            if (item.getName() == null || item.getName().isBlank()) {
                continue;
            }
            Extra extra = new Extra();
            extra.setTenantId(tenantId);
            extra.setName(item.getName().trim());
            extra.setPrice(item.getPrice() != null ? item.getPrice() : java.math.BigDecimal.ZERO);
            extra.setDisplayOrder(order++);
            group.addExtra(extra);
        }
    }

    private ExtraGroupResponse toResponse(ExtraGroup group) {
        List<ExtraGroupResponse.ExtraItem> extras = group.getExtras().stream()
                .map(e -> ExtraGroupResponse.ExtraItem.builder()
                        .id(e.getId().toString())
                        .name(e.getName())
                        .price(e.getPrice())
                        .build())
                .collect(Collectors.toList());

        return ExtraGroupResponse.builder()
                .id(group.getId().toString())
                .name(group.getName())
                .minSelect(group.getMinSelect())
                .maxSelect(group.getMaxSelect())
                .required(group.isRequired())
                .extras(extras)
                .build();
    }
}
