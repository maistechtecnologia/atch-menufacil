-- Enderecos cadastrados pelo customer no storefront (multiplos por cliente).
-- Usados no checkout de delivery. Soft delete via deleted_at (BaseEntity).
-- Multi-tenant via tenant_id (cliente esta atrelado a um tenant).

CREATE TABLE IF NOT EXISTS customer_addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  version BIGINT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMP,
  customer_id UUID NOT NULL,
  label VARCHAR(255) NOT NULL,
  street VARCHAR(255) NOT NULL,
  street_number VARCHAR(50),
  complement VARCHAR(255),
  neighborhood VARCHAR(255),
  city VARCHAR(255),
  state VARCHAR(50),
  zip_code VARCHAR(20),
  reference VARCHAR(500),
  is_default BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_customer_addresses_tenant   ON customer_addresses(tenant_id);
CREATE INDEX IF NOT EXISTS idx_customer_addresses_customer ON customer_addresses(customer_id);
