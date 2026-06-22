package br.com.menufacil.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.UUID;

@Data
public class AssignDeliveryPersonRequest {

    @NotNull(message = "deliveryPersonId e obrigatorio")
    private UUID deliveryPersonId;
}
