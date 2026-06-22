package br.com.menufacil.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CustomerAddressResponse {
    private String id;
    private String label;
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
