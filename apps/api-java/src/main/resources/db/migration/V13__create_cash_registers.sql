-- Caixa do PDV: cada registro = um turno (open->close) com saldo inicial e final.
-- Um tenant tem no maximo 1 caixa OPEN por vez (validacao em service).
-- Historico mantem todos os turnos fechados.

CREATE TABLE IF NOT EXISTS cash_registers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  version BIGINT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMP,
  opened_by UUID NOT NULL,
  closed_by UUID,
  opened_at TIMESTAMP NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMP,
  opening_balance NUMERIC(10,2) NOT NULL DEFAULT 0,
  closing_balance NUMERIC(10,2),
  notes VARCHAR(500)
);

CREATE INDEX IF NOT EXISTS idx_cash_registers_tenant_status
  ON cash_registers(tenant_id, closed_at);
