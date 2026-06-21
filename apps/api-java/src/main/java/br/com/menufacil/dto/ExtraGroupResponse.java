package br.com.menufacil.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

/**
 * Shape devolvida pra UI. Snake_case nos campos compostos
 * (min_select/max_select/is_required) por compat com o storefront e admin
 * que ja consomem o contrato dessa forma.
 */
@Data
@Builder
public class ExtraGroupResponse {

    private String id;
    private String name;

    @JsonProperty("min_select")
    private int minSelect;

    @JsonProperty("max_select")
    private int maxSelect;

    @JsonProperty("is_required")
    private boolean required;

    private List<ExtraItem> extras;

    @Data
    @Builder
    public static class ExtraItem {
        private String id;
        private String name;
        private BigDecimal price;
    }
}
