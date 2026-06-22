package br.com.menufacil.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class CreateCouponRequest {

    @NotBlank(message = "Código do cupom é obrigatório")
    private String code;

    @NotBlank(message = "Tipo de desconto é obrigatório")
    private String discountType;

    @NotNull(message = "Valor do desconto é obrigatório")
    private BigDecimal discountValue;

    /** Front envia como 'minOrder'; backend persiste como 'min_order_value'. */
    @JsonAlias("minOrder")
    private BigDecimal minOrderValue;

    private int maxUses;
    private String validFrom;

    /** Front envia como 'validUntil'; backend persiste como 'valid_to'. */
    @JsonAlias("validUntil")
    private String validTo;

    private Boolean isActive = true;
}
