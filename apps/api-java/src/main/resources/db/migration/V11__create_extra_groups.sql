-- Grupos de extras (adicionais, molhos, coberturas) e seus itens.
-- Ligados a produtos via tabela product_extra_groups (criada quando produtos
-- comecarem a referenciar — por enquanto so o grupo+extras CRUD).
--
-- Pattern: o grupo carrega min_select/max_select/required (regras de UI/checkout)
-- e tem N extras (nome + preco + display_order pra ordenacao drag-and-drop).

CREATE TABLE IF NOT EXISTS extra_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  version BIGINT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMP,
  name VARCHAR(255) NOT NULL,
  min_select INT NOT NULL DEFAULT 0,
  max_select INT NOT NULL DEFAULT 1,
  required BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_extra_groups_tenant ON extra_groups(tenant_id);

CREATE TABLE IF NOT EXISTS extras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  version BIGINT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMP,
  extra_group_id UUID NOT NULL REFERENCES extra_groups(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  price NUMERIC(10,2) NOT NULL DEFAULT 0,
  display_order INT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_extras_group ON extras(extra_group_id);
CREATE INDEX IF NOT EXISTS idx_extras_tenant ON extras(tenant_id);
