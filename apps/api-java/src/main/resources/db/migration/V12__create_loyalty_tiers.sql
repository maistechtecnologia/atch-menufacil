-- Tiers do programa de fidelidade (Bronze/Prata/Ouro etc).
-- Tier do customer e calculado em runtime comparando loyalty_points
-- com min_points dos tiers do tenant (o maior min_points <= pontos = tier ativo).
-- benefits e um array JSON de strings (perks textuais exibidos na UI).

CREATE TABLE IF NOT EXISTS loyalty_tiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  version BIGINT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMP,
  name VARCHAR(120) NOT NULL,
  min_points INT NOT NULL DEFAULT 0,
  multiplier NUMERIC(5,2) NOT NULL DEFAULT 1.00,
  benefits JSONB NOT NULL DEFAULT '[]'::jsonb,
  icon VARCHAR(60) NOT NULL DEFAULT 'medal',
  color VARCHAR(20) NOT NULL DEFAULT '#CD7F32',
  sort_order INT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_loyalty_tiers_tenant
  ON loyalty_tiers(tenant_id, sort_order);
