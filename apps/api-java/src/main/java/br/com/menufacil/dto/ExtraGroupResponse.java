package br.com.menufacil.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
public class ExtraGroupResponse {

    private String id;
    private String name;
    private int minSelect;
    private int maxSelect;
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
