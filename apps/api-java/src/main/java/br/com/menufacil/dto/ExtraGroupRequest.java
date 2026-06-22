package br.com.menufacil.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Data
public class ExtraGroupRequest {

    @NotBlank(message = "Nome do grupo e obrigatorio")
    private String name;

    private int minSelect = 0;

    private int maxSelect = 1;

    private boolean required = false;

    @Valid
    private List<ExtraItem> extras = new ArrayList<>();

    @Data
    public static class ExtraItem {
        @NotBlank(message = "Nome do extra e obrigatorio")
        private String name;
        private BigDecimal price = BigDecimal.ZERO;
    }
}
