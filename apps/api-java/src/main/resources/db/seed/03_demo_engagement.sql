-- =============================================================================
-- DEMO SEED — Engajamento: cupons, promoções, indicações, fidelidade, avaliações
-- Tenant: pizza-express
-- Agente: C  (03_demo_engagement.sql)
--
-- HOW TO RUN (from repo root):
--   docker compose exec -T postgres psql -U menufacil -d menufacil \
--     < apps/api-java/src/main/resources/db/seed/03_demo_engagement.sql
--
-- PRÉ-REQUISITO: 01_demo_catalog.sql e 02_demo_customers_orders.sql
-- já executados (produtos, clientes e pedidos do pizza-express presentes).
--
-- Re-runnable: limpa registros deste tenant antes de inserir (FK-safe).
--
-- Schema source-of-truth: Spring @Entity classes (Hibernate ddl-auto: update).
-- Todas as tabelas herdam BaseEntity → id, tenant_id, version, created_at
-- (NOT NULL), updated_at (NOT NULL), deleted_at (nullable).
-- =============================================================================

-- ── 0. Resolve tenant e configura RLS ─────────────────────────────────────────
DO $$
DECLARE
    v_tid UUID;
BEGIN
    SELECT id INTO v_tid FROM tenants WHERE slug = 'pizza-express';
    IF v_tid IS NULL THEN
        RAISE EXCEPTION 'Tenant pizza-express não encontrado. Execute 01_demo_catalog.sql primeiro.';
    END IF;
    PERFORM set_config('app.current_tenant_id', v_tid::text, false);
END $$;

-- ── 1. LIMPEZA FK-SAFE (reversa de dependências) ─────────────────────────────

-- wallet_transactions → wallets
DELETE FROM wallet_transactions
WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'pizza-express');

DELETE FROM wallets
WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'pizza-express');

-- reviews
DELETE FROM reviews
WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'pizza-express');

-- loyalty_redemptions → loyalty_rewards → loyalty_tiers
DELETE FROM loyalty_redemptions
WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'pizza-express');

DELETE FROM loyalty_rewards
WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'pizza-express');

DELETE FROM loyalty_tiers
WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'pizza-express');

-- referrals
DELETE FROM referrals
WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'pizza-express');

-- promotions
DELETE FROM promotions
WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'pizza-express');

-- coupons
DELETE FROM coupons
WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'pizza-express');

-- =============================================================================
-- 2. COUPONS (~8 cupons)
-- Entity: Coupon extends BaseEntity
-- Columns: id, tenant_id, version, created_at (NN), updated_at (NN), deleted_at,
--   code (NN unique), discount_type (NN), discount_value (NN),
--   min_order_value, max_uses, current_uses (NN), valid_from, valid_to,
--   is_active (NN) — field: active, @Column(name="is_active")
-- =============================================================================
INSERT INTO coupons (
    id, tenant_id, version, created_at, updated_at,
    code, discount_type, discount_value, min_order_value,
    max_uses, current_uses, valid_from, valid_to, is_active
)
SELECT
    gen_random_uuid(),
    t.id,
    0,
    NOW() AT TIME ZONE 'UTC',
    NOW() AT TIME ZONE 'UTC',
    c.code,
    c.discount_type,
    c.discount_value,
    c.min_order_value,
    c.max_uses,
    c.current_uses,
    c.valid_from AT TIME ZONE 'UTC',
    c.valid_to   AT TIME ZONE 'UTC',
    c.is_active
FROM tenants t
CROSS JOIN (VALUES
    -- code,           disc_type,  disc_val, min_order, max_uses, cur_uses, valid_from,                        valid_to,                           is_active
    ('BEMVINDO10',     'percent',  10.00,    30.00,     500,      47,       NOW() - INTERVAL '60 days',        NOW() + INTERVAL '30 days',         TRUE),
    ('PIZZA20OFF',     'percent',  20.00,    50.00,     200,      89,       NOW() - INTERVAL '30 days',        NOW() + INTERVAL '60 days',         TRUE),
    ('FRETE0',         'fixed',    8.00,     40.00,     300,      122,      NOW() - INTERVAL '45 days',        NOW() + INTERVAL '15 days',         TRUE),
    ('ANIVERSARIO15',  'percent',  15.00,    0.00,      100,      34,       NOW() - INTERVAL '10 days',        NOW() + INTERVAL '5 days',          TRUE),
    ('COMBO5REAIS',    'fixed',    5.00,     35.00,     150,      67,       NOW() - INTERVAL '20 days',        NOW() + INTERVAL '40 days',         TRUE),
    ('VOLTA10',        'percent',  10.00,    25.00,     400,      201,      NOW() - INTERVAL '80 days',        NOW() - INTERVAL '10 days',         FALSE),
    ('BLACKFRIDAY25',  'percent',  25.00,    60.00,     1000,     743,      NOW() - INTERVAL '90 days',        NOW() - INTERVAL '60 days',         FALSE),
    ('SABADO15',       'percent',  15.00,    45.00,     200,      18,       NOW() - INTERVAL '5 days',         NOW() + INTERVAL '25 days',         TRUE)
) AS c(code, discount_type, discount_value, min_order_value, max_uses, current_uses, valid_from, valid_to, is_active)
WHERE t.slug = 'pizza-express';

-- =============================================================================
-- 3. PROMOTIONS (~4 promoções)
-- Entity: Promotion extends BaseEntity
-- Columns: id, tenant_id, version, created_at (NN), updated_at (NN), deleted_at,
--   name (NN), description, type (NN), rules (jsonb), schedule (jsonb),
--   discount_type (NN), discount_value (NN), is_active (NN), valid_from, valid_to
-- =============================================================================
INSERT INTO promotions (
    id, tenant_id, version, created_at, updated_at,
    name, description, type, rules, schedule,
    discount_type, discount_value, is_active, valid_from, valid_to
)
SELECT
    gen_random_uuid(),
    t.id,
    0,
    NOW() AT TIME ZONE 'UTC',
    NOW() AT TIME ZONE 'UTC',
    p.name,
    p.description,
    p.type,
    p.rules::jsonb,
    p.schedule::jsonb,
    p.discount_type,
    p.discount_value,
    p.is_active,
    p.valid_from AT TIME ZONE 'UTC',
    p.valid_to   AT TIME ZONE 'UTC'
FROM tenants t
CROSS JOIN (VALUES
    (
        'Happy Hour das 17h às 19h',
        'Desconto especial nas pizzas individuais de segunda a quinta das 17h às 19h',
        'happy_hour',
        '{"min_order_value": 25.00}',
        '{"days": [1, 2, 3, 4], "start_time": "17:00", "end_time": "19:00"}',
        'percent',
        20.00,
        TRUE,
        NOW() - INTERVAL '30 days',
        NOW() + INTERVAL '90 days'
    ),
    (
        'Combo Família Fim de Semana',
        'Compre 2 pizzas grandes e ganhe uma sobremesa',
        'combo',
        '{"buy_quantity": 2, "get_quantity": 1, "min_order_value": 80.00}',
        '{"days": [6, 0], "start_time": "11:00", "end_time": "23:00"}',
        'fixed',
        25.00,
        TRUE,
        NOW() - INTERVAL '14 days',
        NOW() + INTERVAL '76 days'
    ),
    (
        'Promoção de Terça',
        '15% de desconto em todas as pizzas às terças-feiras',
        'weekday',
        '{"min_order_value": 40.00}',
        '{"days": [2], "start_time": "11:00", "end_time": "23:00"}',
        'percent',
        15.00,
        TRUE,
        NOW() - INTERVAL '60 days',
        NOW() + INTERVAL '30 days'
    ),
    (
        'Leve 3 Pague 2',
        'Na compra de 3 pizzas, a mais barata sai de graça',
        'buy_x_get_y',
        '{"buy_quantity": 3, "get_quantity": 1, "min_order_value": 90.00}',
        '{"days": [0, 1, 2, 3, 4, 5, 6], "start_time": "11:00", "end_time": "22:00"}',
        'percent',
        33.00,
        FALSE,
        NOW() - INTERVAL '90 days',
        NOW() - INTERVAL '30 days'
    )
) AS p(name, description, type, rules, schedule, discount_type, discount_value, is_active, valid_from, valid_to)
WHERE t.slug = 'pizza-express';

-- =============================================================================
-- 4. REFERRALS (~30 indicações entre clientes seedados)
-- Entity: Referral extends BaseEntity
-- Columns: id, tenant_id, version, created_at (NN), updated_at (NN), deleted_at,
--   referrer_id (NN), referred_id, code (NN unique length=8), reward_given (NN),
--   points_awarded (NN)
-- =============================================================================
INSERT INTO referrals (
    id, tenant_id, version, created_at, updated_at,
    referrer_id, referred_id, code, reward_given, points_awarded
)
WITH ranked_customers AS (
    SELECT
        id,
        ROW_NUMBER() OVER (ORDER BY created_at, id) AS rn
    FROM customers
    WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'pizza-express')
    ORDER BY created_at, id
    LIMIT 40
),
referral_pairs AS (
    SELECT
        r1.id   AS referrer_id,
        r2.id   AS referred_id,
        r1.rn   AS rn1,
        r2.rn   AS rn2
    FROM ranked_customers r1
    JOIN ranked_customers r2
      ON r2.rn = (r1.rn % 39) + 1  -- offset circular, garante referrer != referred
    WHERE r1.rn <= 30
)
SELECT
    gen_random_uuid(),
    (SELECT id FROM tenants WHERE slug = 'pizza-express'),
    0,
    NOW() AT TIME ZONE 'UTC' - (rp.rn1 * INTERVAL '2 days'),
    NOW() AT TIME ZONE 'UTC' - (rp.rn1 * INTERVAL '2 days'),
    rp.referrer_id,
    rp.referred_id,
    -- código 8 chars único: REFXXX + zero-padded rn
    UPPER(SUBSTRING(MD5(rp.referrer_id::text || rp.rn1::text) FROM 1 FOR 6)) || LPAD(rp.rn1::text, 2, '0'),
    CASE WHEN rp.rn1 <= 20 THEN TRUE ELSE FALSE END,
    CASE WHEN rp.rn1 <= 20 THEN 50 ELSE 0 END
FROM referral_pairs rp;

-- =============================================================================
-- 5. LOYALTY TIERS (Bronze / Prata / Ouro)
-- Entity: LoyaltyTier extends BaseEntity
-- Columns: id, tenant_id, version, created_at (NN), updated_at (NN), deleted_at,
--   name (NN length=120), min_points (NN), multiplier (NN precision=5,scale=2),
--   benefits (jsonb NN), icon (NN length=60), color (NN length=20),
--   sort_order (NN)
-- =============================================================================
INSERT INTO loyalty_tiers (
    id, tenant_id, version, created_at, updated_at,
    name, min_points, multiplier, benefits, icon, color, sort_order
)
SELECT
    gen_random_uuid(),
    t.id,
    0,
    NOW() AT TIME ZONE 'UTC',
    NOW() AT TIME ZONE 'UTC',
    lt.name,
    lt.min_points,
    lt.multiplier,
    lt.benefits::jsonb,
    lt.icon,
    lt.color,
    lt.sort_order
FROM tenants t
CROSS JOIN (VALUES
    ('Bronze', 0,    1.00, '["Acesso ao programa de pontos", "Cupom de boas-vindas 5%"]',                         'medal',  '#CD7F32', 1),
    ('Prata',  500,  1.25, '["Multiplicador 1.25x em pontos", "Frete grátis acima de R$60", "Desconto 10%"]',     'star',   '#C0C0C0', 2),
    ('Ouro',   2000, 1.50, '["Multiplicador 1.5x em pontos", "Frete grátis sempre", "Desconto 15%", "Brinde mensal"]', 'crown', '#FFD700', 3)
) AS lt(name, min_points, multiplier, benefits, icon, color, sort_order)
WHERE t.slug = 'pizza-express';

-- =============================================================================
-- 6. LOYALTY REWARDS (recompensas resgatáveis)
-- Entity: LoyaltyReward extends BaseEntity
-- Columns: id, tenant_id, version, created_at (NN), updated_at (NN), deleted_at,
--   name (NN), description, points_required (NN), reward_type (NN),
--   reward_value (precision=10,scale=2), product_id (uuid nullable),
--   is_active (NN), cooldown_hours, expiration_hours,
--   max_redemptions_per_customer
-- NOTE: no "used_at" or "coupon_code" on this entity.
-- =============================================================================
INSERT INTO loyalty_rewards (
    id, tenant_id, version, created_at, updated_at,
    name, description, points_required, reward_type, reward_value,
    is_active, max_redemptions_per_customer, cooldown_hours, expiration_hours
)
SELECT
    gen_random_uuid(),
    t.id,
    0,
    NOW() AT TIME ZONE 'UTC',
    NOW() AT TIME ZONE 'UTC',
    lr.name,
    lr.description,
    lr.points_required,
    lr.reward_type,
    lr.reward_value,
    lr.is_active,
    lr.max_redemptions_per_customer,
    lr.cooldown_hours,
    lr.expiration_hours
FROM tenants t
CROSS JOIN (VALUES
    ('Desconto R$5',        'R$5 de desconto no próximo pedido',           100, 'discount_fixed',   5.00,  TRUE, 3, 24, 72),
    ('Desconto 10%',        '10% de desconto no próximo pedido',           200, 'discount_percent', 10.00, TRUE, 2, 48, 120),
    ('Pizza Pequena Grátis','Uma pizza pequena grátis na próxima compra',  500, 'free_product',     0.00,  TRUE, 1, 168, 336),
    ('Desconto R$15',       'R$15 de desconto em pedidos acima de R$80',   300, 'discount_fixed',   15.00, TRUE, 2, 72, 144),
    ('Desconto 20%',        '20% de desconto — exclusivo Ouro',            600, 'discount_percent', 20.00, TRUE, 1, 168, 240)
) AS lr(name, description, points_required, reward_type, reward_value, is_active, max_redemptions_per_customer, cooldown_hours, expiration_hours)
WHERE t.slug = 'pizza-express';

-- =============================================================================
-- 7. LOYALTY REDEMPTIONS (~20 resgates de clientes)
-- Entity: LoyaltyRedemption extends BaseEntity
-- Columns: id, tenant_id, version, created_at (NN), updated_at (NN), deleted_at,
--   customer_id (NN), reward_id (NN), points_spent (NN), status (NN),
--   expires_at (nullable)
-- REMOVED (not on entity): coupon_code, used_at
-- =============================================================================
INSERT INTO loyalty_redemptions (
    id, tenant_id, version, created_at, updated_at,
    customer_id, reward_id, points_spent, status, expires_at
)
WITH tenant AS (
    SELECT id FROM tenants WHERE slug = 'pizza-express'
),
ranked_customers AS (
    SELECT id, loyalty_points,
           ROW_NUMBER() OVER (ORDER BY loyalty_points DESC, id) AS rn
    FROM customers
    WHERE tenant_id = (SELECT id FROM tenant)
      AND loyalty_points >= 100
    LIMIT 20
),
ranked_rewards AS (
    SELECT id, points_required,
           ROW_NUMBER() OVER (ORDER BY points_required, id) AS rn
    FROM loyalty_rewards
    WHERE tenant_id = (SELECT id FROM tenant)
),
reward_count AS (
    SELECT COUNT(*) AS cnt FROM ranked_rewards
)
SELECT
    gen_random_uuid(),
    (SELECT id FROM tenant),
    0,
    NOW() AT TIME ZONE 'UTC' - (rc.rn * INTERVAL '3 days'),
    NOW() AT TIME ZONE 'UTC' - (rc.rn * INTERVAL '3 days'),
    rc.id,
    rr.id,
    rr.points_required,
    CASE
        WHEN rc.rn <= 12 THEN 'used'
        WHEN rc.rn <= 17 THEN 'pending'
        ELSE 'expired'
    END,
    NOW() AT TIME ZONE 'UTC' + INTERVAL '72 hours'
FROM ranked_customers rc
JOIN ranked_rewards rr ON rr.rn = ((rc.rn - 1) % (SELECT cnt FROM reward_count)::int) + 1;

-- =============================================================================
-- 8. REVIEWS (~50 avaliações referenciando customers + orders do seed)
-- Entity: Review extends BaseEntity
-- Columns: id, tenant_id, version, created_at (NN), updated_at (NN), deleted_at,
--   order_id (NN), customer_id (NN), rating (NN), comment, reply, replied_at
-- NOTE: Review DOES extend BaseEntity → must include version + updated_at.
--   Previous seed comment claiming it lacked version/updated_at was wrong
--   (was based on TypeORM assumption, not the Spring entity).
-- =============================================================================
INSERT INTO reviews (
    id, tenant_id, version, created_at, updated_at,
    order_id, customer_id, rating, comment, reply, replied_at
)
WITH tenant AS (
    SELECT id FROM tenants WHERE slug = 'pizza-express'
),
eligible_orders AS (
    -- pedidos terminais com cliente associado
    SELECT o.id AS order_id, o.customer_id,
           ROW_NUMBER() OVER (ORDER BY o.created_at DESC, o.id) AS rn
    FROM orders o
    WHERE o.tenant_id = (SELECT id FROM tenant)
      AND o.customer_id IS NOT NULL
      AND o.status IN ('delivered', 'picked_up', 'served')
    LIMIT 60
),
review_data AS (
    SELECT
        eo.order_id,
        eo.customer_id,
        eo.rn,
        -- distribuição de ratings: maioria 4-5, alguns 3, poucos 1-2
        CASE
            WHEN eo.rn % 10 = 0 THEN 1
            WHEN eo.rn % 10 = 1 THEN 2
            WHEN eo.rn % 7  = 0 THEN 3
            WHEN eo.rn % 3  = 0 THEN 4
            ELSE 5
        END AS rating,
        CASE (eo.rn % 10)
            WHEN 0 THEN 'Pedido chegou frio e atrasado. Decepcionante.'
            WHEN 1 THEN 'A pizza estava crua no meio. Não voltarei.'
            WHEN 2 THEN 'Sabor bom, mas demorou mais que o esperado.'
            WHEN 3 THEN 'Pizza boa, entrega no prazo. Recomendo!'
            WHEN 4 THEN 'Massa excelente, molho saboroso. Nota 10!'
            WHEN 5 THEN 'Melhor pizza da cidade! Sempre peço aqui.'
            WHEN 6 THEN 'Atendimento ótimo, pizza chegou quentinha.'
            WHEN 7 THEN 'Gostei bastante, voltarei com certeza.'
            WHEN 8 THEN 'Pizza deliciosa e entrega rápida!'
            WHEN 9 THEN 'Muito bom, massa crocante e recheio generoso.'
            ELSE 'Experiência agradável no geral.'
        END AS comment,
        CASE WHEN eo.rn % 5 = 0 THEN 'Obrigado pelo feedback! Trabalharemos para melhorar.' ELSE NULL END AS reply,
        CASE WHEN eo.rn % 5 = 0 THEN NOW() AT TIME ZONE 'UTC' - (eo.rn * INTERVAL '12 hours') ELSE NULL END AS replied_at
    FROM eligible_orders eo
    WHERE eo.rn <= 50
)
SELECT
    gen_random_uuid(),
    (SELECT id FROM tenant),
    0,
    NOW() AT TIME ZONE 'UTC' - (rd.rn * INTERVAL '1 day') - (rd.rn % 12 * INTERVAL '1 hour'),
    NOW() AT TIME ZONE 'UTC' - (rd.rn * INTERVAL '1 day') - (rd.rn % 12 * INTERVAL '1 hour'),
    rd.order_id,
    rd.customer_id,
    rd.rating,
    rd.comment,
    rd.reply,
    rd.replied_at
FROM review_data rd;

-- =============================================================================
-- 9. WALLETS + WALLET_TRANSACTIONS (~15 clientes)
-- Entity: Wallet extends BaseEntity
--   Columns: id, tenant_id, version, created_at (NN), updated_at (NN), deleted_at,
--   customer_id (NN), balance (NN precision=10,scale=2)
-- Entity: WalletTransaction extends BaseEntity
--   Columns: id, tenant_id, version, created_at (NN), updated_at (NN), deleted_at,
--   wallet_id (NN), type (NN), amount (NN precision=10,scale=2),
--   description, order_id (uuid nullable)
-- =============================================================================

-- 9a. Wallets
INSERT INTO wallets (id, tenant_id, version, created_at, updated_at, customer_id, balance)
SELECT
    gen_random_uuid(),
    (SELECT id FROM tenants WHERE slug = 'pizza-express'),
    0,
    NOW() AT TIME ZONE 'UTC' - (wc.rn * INTERVAL '5 days'),
    NOW() AT TIME ZONE 'UTC',
    wc.customer_id,
    wc.balance
FROM (
    SELECT id AS customer_id,
           ROW_NUMBER() OVER (ORDER BY loyalty_points DESC, id) AS rn,
           ROUND((RANDOM() * 80 + 5)::numeric, 2) AS balance
    FROM customers
    WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'pizza-express')
    LIMIT 15
) wc;

-- 9b. Wallet transactions (créditos de cashback e débitos)
INSERT INTO wallet_transactions (
    id, tenant_id, version, created_at, updated_at, wallet_id, type, amount, description, order_id
)
WITH tenant AS (
    SELECT id FROM tenants WHERE slug = 'pizza-express'
),
wallet_list AS (
    SELECT w.id AS wallet_id,
           w.customer_id,
           ROW_NUMBER() OVER (ORDER BY w.created_at DESC) AS wrn
    FROM wallets w
    WHERE w.tenant_id = (SELECT id FROM tenant)
),
customer_orders AS (
    SELECT o.id AS order_id,
           o.customer_id,
           ROW_NUMBER() OVER (PARTITION BY o.customer_id ORDER BY o.created_at DESC) AS orn
    FROM orders o
    WHERE o.tenant_id = (SELECT id FROM tenant)
      AND o.status IN ('delivered', 'picked_up', 'served')
)
-- crédito 1: cashback de pedido
SELECT
    gen_random_uuid(),
    (SELECT id FROM tenant),
    0,
    NOW() AT TIME ZONE 'UTC' - (wl.wrn * INTERVAL '3 days'),
    NOW() AT TIME ZONE 'UTC' - (wl.wrn * INTERVAL '3 days'),
    wl.wallet_id,
    'credit',
    ROUND((RANDOM() * 20 + 3)::numeric, 2),
    'Cashback pedido',
    co.order_id
FROM wallet_list wl
LEFT JOIN customer_orders co ON co.customer_id = wl.customer_id AND co.orn = 1

UNION ALL

-- crédito 2: cashback fidelidade
SELECT
    gen_random_uuid(),
    (SELECT id FROM tenant),
    0,
    NOW() AT TIME ZONE 'UTC' - (wl.wrn * INTERVAL '6 days'),
    NOW() AT TIME ZONE 'UTC' - (wl.wrn * INTERVAL '6 days'),
    wl.wallet_id,
    'credit',
    ROUND((RANDOM() * 15 + 2)::numeric, 2),
    'Cashback fidelidade',
    co2.order_id
FROM wallet_list wl
LEFT JOIN customer_orders co2 ON co2.customer_id = wl.customer_id AND co2.orn = 2

UNION ALL

-- débito: desconto aplicado
SELECT
    gen_random_uuid(),
    (SELECT id FROM tenant),
    0,
    NOW() AT TIME ZONE 'UTC' - (wl.wrn * INTERVAL '1 day'),
    NOW() AT TIME ZONE 'UTC' - (wl.wrn * INTERVAL '1 day'),
    wl.wallet_id,
    'debit',
    ROUND((RANDOM() * 10 + 1)::numeric, 2),
    'Desconto aplicado no pedido',
    co3.order_id
FROM wallet_list wl
LEFT JOIN customer_orders co3 ON co3.customer_id = wl.customer_id AND co3.orn = 3;

-- =============================================================================
-- 10. VERIFICAÇÃO FINAL
-- =============================================================================
SELECT 'coupons'             AS tabela, COUNT(*) AS total FROM coupons             WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'pizza-express')
UNION ALL
SELECT 'promotions',                    COUNT(*)          FROM promotions           WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'pizza-express')
UNION ALL
SELECT 'referrals',                     COUNT(*)          FROM referrals            WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'pizza-express')
UNION ALL
SELECT 'loyalty_tiers',                 COUNT(*)          FROM loyalty_tiers        WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'pizza-express')
UNION ALL
SELECT 'loyalty_rewards',               COUNT(*)          FROM loyalty_rewards      WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'pizza-express')
UNION ALL
SELECT 'loyalty_redemptions',           COUNT(*)          FROM loyalty_redemptions  WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'pizza-express')
UNION ALL
SELECT 'reviews',                       COUNT(*)          FROM reviews              WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'pizza-express')
UNION ALL
SELECT 'wallets',                       COUNT(*)          FROM wallets              WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'pizza-express')
UNION ALL
SELECT 'wallet_transactions',           COUNT(*)          FROM wallet_transactions  WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'pizza-express');
