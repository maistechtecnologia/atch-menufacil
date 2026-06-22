package br.com.menufacil.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.UUID;

@Data
public class TransferTableRequest {

    @NotNull(message = "ID da mesa de destino e obrigatorio")
    private UUID targetTableId;
}
