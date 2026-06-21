-- Receita do produto: associa um produto a itens de inventario que ele consome
-- quando vendido (ex.: produto "X-Burger" consome 1 pao + 100g hamburguer +
-- 30g queijo). Usado pra abater estoque automaticamente ao confirmar pedido.

CREATE TABLE IF NOT EXISTS product_recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  version BIGINT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMP,
  product_id UUID NOT NULL,
  inventory_item_id UUID NOT NULL,
  quantity_per_unit NUMERIC(12,3) NOT NULL DEFAULT 1.000,
  UNIQUE (tenant_id, product_id, inventory_item_id)
);

CREATE INDEX IF NOT EXISTS idx_product_recipes_product
  ON product_recipes(tenant_id, product_id);
