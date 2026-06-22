package br.com.menufacil.service;

import br.com.menufacil.converter.TenantConverter;
import br.com.menufacil.domain.models.Tenant;
import br.com.menufacil.dto.TenantPublicResponse;
import br.com.menufacil.dto.UpdateTenantRequest;
import br.com.menufacil.repository.TenantRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TenantService {

    private final TenantRepository tenantRepository;
    private final TenantConverter tenantConverter;

    public TenantPublicResponse findBySlug(String slug) {
        Tenant tenant = tenantRepository.findBySlugAndActiveTrue(slug)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Estabelecimento não encontrado"));

        log.info("Tenant consultado por slug: {}", slug);
        return tenantConverter.toPublicResponse(tenant);
    }

    public TenantPublicResponse findPublicById(UUID id) {
        Tenant tenant = tenantRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Estabelecimento não encontrado"));

        log.info("Tenant consultado por id: {}", id);
        return tenantConverter.toPublicResponse(tenant);
    }

    public Tenant findById(UUID id) {
        return tenantRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Estabelecimento não encontrado"));
    }

    @Transactional
    public TenantPublicResponse update(UUID id, UpdateTenantRequest request) {
        Tenant tenant = tenantRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Estabelecimento não encontrado"));

        if (request.getName() != null) tenant.setName(request.getName());
        if (request.getPhone() != null) tenant.setPhone(request.getPhone());
        if (request.getAddress() != null) tenant.setAddress(request.getAddress());
        if (request.getLogoUrl() != null) tenant.setLogoUrl(request.getLogoUrl());
        if (request.getBannerUrl() != null) tenant.setBannerUrl(request.getBannerUrl());
        if (request.getPrimaryColor() != null) tenant.setPrimaryColor(request.getPrimaryColor());
        if (request.getSecondaryColor() != null) tenant.setSecondaryColor(request.getSecondaryColor());
        if (request.getAccentColor() != null) tenant.setAccentColor(request.getAccentColor());
        if (request.getBusinessHours() != null) tenant.setBusinessHours(request.getBusinessHours());
        if (request.getOrderModes() != null) tenant.setOrderModes(request.getOrderModes());
        if (request.getPaymentConfig() != null) tenant.setPaymentConfig(request.getPaymentConfig());
        if (request.getCancelTimeLimit() != null) tenant.setCancelTimeLimit(request.getCancelTimeLimit());

        tenantRepository.save(tenant);
        log.info("Tenant '{}' atualizado pelo admin", tenant.getName());

        return tenantConverter.toPublicResponse(tenant);
    }
}
