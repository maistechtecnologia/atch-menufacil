package br.com.menufacil.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BulkUpdateTenantsRequest {

    @NotNull(message = "Action is required")
    private String action;

    @NotEmpty(message = "At least one tenant ID must be provided")
    private List<UUID> ids;

    private UUID planId;
}
