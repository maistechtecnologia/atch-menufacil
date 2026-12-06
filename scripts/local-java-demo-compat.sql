-- Somente banco local de demonstracao: executar depois do seed Node e da inicializacao do Hibernate Java.
BEGIN;
alter table if exists audit_logs alter column details set data type jsonb USING details::jsonb;
alter table if exists categories add column if not exists created_at timestamp(6) default CURRENT_TIMESTAMP not null;
alter table if exists categories add column if not exists updated_at timestamp(6) default CURRENT_TIMESTAMP not null;
alter table if exists delivery_zones add column if not exists created_at timestamp(6) default CURRENT_TIMESTAMP not null;
alter table if exists delivery_zones add column if not exists updated_at timestamp(6) default CURRENT_TIMESTAMP not null;
alter table if exists loyalty_tiers alter column benefits set data type jsonb USING benefits::jsonb;
alter table if exists orders alter column order_number set data type integer USING order_number::integer;
alter table if exists products add column if not exists created_at timestamp(6) default CURRENT_TIMESTAMP not null;
alter table if exists products add column if not exists updated_at timestamp(6) default CURRENT_TIMESTAMP not null;
alter table products alter column dietary_tags drop default;
alter table if exists products alter column dietary_tags set data type jsonb USING dietary_tags::jsonb;
alter table if exists reservations alter column table_id set data type uuid USING table_id::uuid;
INSERT INTO restaurant_tables (id,tenant_id,number,capacity,status,qr_code,sort_order,version,created_at,updated_at)
SELECT id,tenant_id,number,capacity,status::text,qr_code_url,sort_order,0,created_at,updated_at FROM tables
ON CONFLICT (id) DO NOTHING;
COMMIT;
