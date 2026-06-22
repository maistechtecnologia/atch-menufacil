package br.com.menufacil.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CustomerAddressRequest {

    @NotBlank(message = "Label é obrigatório")
    private String label;

    @NotBlank(message = "Rua é obrigatória")
    private String street;

    private String streetNumber;
    private String complement;
    private String neighborhood;
    private String city;
    private String state;
    private String zipCode;
    private String reference;
    private boolean defaultAddress;
}
