-- Blacklist de refresh tokens revogados (rotacao no /auth/refresh).
-- Cada linha = um jti que ja foi usado uma vez. Refresh duplicado com o
-- mesmo jti dispara 401 ate o expires_at passar.
-- O CleanupWorker purga linhas expiradas no job diario das 03h.

CREATE TABLE IF NOT EXISTS revoked_refresh_tokens (
  jti UUID PRIMARY KEY,
  expires_at TIMESTAMP NOT NULL,
  revoked_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_revoked_refresh_expires
  ON revoked_refresh_tokens(expires_at);
