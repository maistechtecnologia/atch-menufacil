-- Variações de produto (ex: tamanhos, sabores) e vínculo produto↔grupo-de-extras.
-- Ambas as tabelas seguem o mesmo padrão das demais tabelas multi-tenant
-- (BaseEntity: id, tenant_id, version, created_at, updated_at, deleted_at).

CREATE TABLE IF NOT EXISTS product_variations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  version BIGINT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMP,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(10,2) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_product_variations_product ON product_variations(product_id);
CREATE INDEX IF NOT EXISTS idx_product_variations_tenant  ON product_variations(tenant_id);

-- Tabela de junção produto ↔ grupo-de-extras (N:M)
CREATE TABLE IF NOT EXISTS product_extra_groups (
  product_id     UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  extra_group_id UUID NOT NULL REFERENCES extra_groups(id) ON DELETE CASCADE,
  tenant_id      UUID,
  PRIMARY KEY (product_id, extra_group_id)
);

CREATE INDEX IF NOT EXISTS idx_product_extra_groups_product ON product_extra_groups(product_id);

-- Aplicar RLS nas duas novas tabelas usando o mesmo padrão do V2
DO $$
DECLARE
    tbl TEXT;
BEGIN
    FOR tbl IN SELECT unnest(ARRAY['product_variations', 'product_extra_groups'])
    LOOP
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = tbl) THEN
            EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
            EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tbl);
            EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON %I', tbl);
            EXECUTE format(
                'CREATE POLICY tenant_isolation ON %I ' ||
                'USING (tenant_id::text = current_setting(''app.current_tenant_id'', true)) ' ||
                'WITH CHECK (tenant_id::text = current_setting(''app.current_tenant_id'', true))',
                tbl
            );
            RAISE NOTICE 'RLS habilitado na tabela: %', tbl;
        ELSE
            RAISE NOTICE 'Tabela % não existe, pulando...', tbl;
        END IF;
    END LOOP;
END $$;
