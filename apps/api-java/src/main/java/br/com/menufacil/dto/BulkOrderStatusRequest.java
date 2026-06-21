package br.com.menufacil.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;
import java.util.UUID;

/**
 * Body de PUT /orders/bulk-status — atualiza varios pedidos pra um mesmo status,
 * ou aplica uma {@code action} pre-definida ("cancel_all", "mark_paid", etc).
 */
@Data
public class BulkOrderStatusRequest {

    /** Acao de alto nivel; quando nulo, usa o campo {@link #status}. */
    private String action;

    @NotEmpty(message = "ids nao pode ser vazio")
    @NotNull
    private List<UUID> ids;

    /** Status alvo quando action = null ou == "set_status". */
    private String status;
}
