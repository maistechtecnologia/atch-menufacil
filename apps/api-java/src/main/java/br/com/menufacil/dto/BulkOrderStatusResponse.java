package br.com.menufacil.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class BulkOrderStatusResponse {
    private int affected;
    private List<String> errors;
}
