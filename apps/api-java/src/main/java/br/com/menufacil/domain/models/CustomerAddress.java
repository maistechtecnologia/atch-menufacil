package br.com.menufacil.domain.models;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

/**
 * Endereco de entrega salvo por um customer (storefront).
 *
 * Cada customer pode ter varios enderecos cadastrados — usados no checkout.
 * Multi-tenant via {@link BaseEntity#getTenantId()} (cliente esta atrelado a um tenant).
 */
@Getter
@Setter
@Entity
@Table(name = "customer_addresses")
public class CustomerAddress extends BaseEntity {

    @Column(name = "customer_id", nullable = false, columnDefinition = "uuid")
    private UUID customerId;

    @Column(nullable = false)
    private String label;

    @Column(nullable = false)
    private String street;

    @Column(name = "street_number")
    private String streetNumber;

    private String complement;

    private String neighborhood;

    private String city;

    private String state;

    @Column(name = "zip_code")
    private String zipCode;

    private String reference;

    @Column(name = "is_default", nullable = false)
    private boolean defaultAddress = false;
}
