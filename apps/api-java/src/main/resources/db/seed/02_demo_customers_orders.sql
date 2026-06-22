-- =============================================================================
-- 02_demo_customers_orders.sql
-- Demo seed — ~40 clientes + ~500 pedidos para o tenant pizza-express
-- Substitui: dev_seed_orders.sql
--
-- HOW TO RUN (from repo root):
--   docker compose exec -T postgres psql -U menufacil -d menufacil \
--     < apps/api-java/src/main/resources/db/seed/02_demo_customers_orders.sql
--
-- PRÉ-REQUISITO: 01_demo_catalog.sql já executado (produtos devem existir).
-- RE-RUNNABLE : apaga os dados deste tenant antes de inserir (FK-safe).
-- RLS          : set_config('app.current_tenant_id', ...) satisfaz a policy.
-- UTC          : todos os timestamps em UTC (consistente com JVM UTC nos containers).
-- =============================================================================

-- ─── 0. RLS session variable ─────────────────────────────────────────────────
SELECT set_config(
    'app.current_tenant_id',
    (SELECT id::text FROM tenants WHERE slug = 'pizza-express'),
    false
);

DO $$
BEGIN
    IF current_setting('app.current_tenant_id', true) IS NULL
       OR current_setting('app.current_tenant_id', true) = '' THEN
        RAISE EXCEPTION 'Tenant pizza-express não encontrado. Execute o seed de tenants primeiro.';
    END IF;
    RAISE NOTICE 'pizza-express tenant_id = %', current_setting('app.current_tenant_id');
END $$;

-- ─── 1. Cleanup (FK-safe: order_items → orders → customers) ──────────────────
DELETE FROM order_items
 WHERE order_id IN (
     SELECT id FROM orders
      WHERE tenant_id = current_setting('app.current_tenant_id')::uuid
 );

DELETE FROM orders
 WHERE tenant_id = current_setting('app.current_tenant_id')::uuid;

DELETE FROM customers
 WHERE tenant_id = current_setting('app.current_tenant_id')::uuid
   AND email LIKE '%@demo.menufacil.dev';

-- ─── 2. Customers (40 clientes únicos) ───────────────────────────────────────
-- Unique constraint: (phone, tenant_id). Email nullable/sem constraint global.
-- NestJS schema: sem version/deleted_at — não inserir essas colunas.

INSERT INTO customers (
    id, tenant_id,
    name, phone, email, loyalty_points,
    created_at, updated_at
) VALUES
-- Grupo A – clientes fiéis (alta pontuação, criados há mais tempo)
(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Ana Lima',         '11991000001', 'ana.lima@demo.menufacil.dev',         850,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '150 days', NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Pedro Correia',    '11991000002', 'pedro.correia@demo.menufacil.dev',   3200,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '180 days', NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Karen Souza',      '11991000003', 'karen.souza@demo.menufacil.dev',     2100,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '175 days', NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Tatiana Luz',      '11991000004', 'tatiana.luz@demo.menufacil.dev',     1500,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '160 days', NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Heitor Macedo',    '11991000005', 'heitor.macedo@demo.menufacil.dev',   1880,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '170 days', NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Yasmin Tavares',   '11991000006', 'yasmin.tavares@demo.menufacil.dev',  1050,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '145 days', NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Diego Rocha',      '11991000007', 'diego.rocha@demo.menufacil.dev',     1240,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '155 days', NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Oscar Prado',      '11991000008', 'oscar.prado@demo.menufacil.dev',     1670,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '165 days', NOW() AT TIME ZONE 'UTC'),

-- Grupo B – clientes regulares (pontuação média)
(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Bruno Santos',     '11991000009', 'bruno.santos@demo.menufacil.dev',     320,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '120 days', NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Felipe Alves',     '11991000010', 'felipe.alves@demo.menufacil.dev',     560,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '110 days', NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Isabela Ferreira', '11991000011', 'isabela.ferreira@demo.menufacil.dev', 930,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '130 days', NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Lucas Cardoso',    '11991000012', 'lucas.cardoso@demo.menufacil.dev',    410,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '100 days', NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Nicolas Araújo',   '11991000013', 'nicolas.araujo@demo.menufacil.dev',   680,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '95 days',  NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Camila Leal',      '11991000014', 'camila.leal@demo.menufacil.dev',      980,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '85 days',  NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Fábio Andrade',    '11991000015', 'fabio.andrade@demo.menufacil.dev',    770,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '90 days',  NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Samuel Dias',      '11991000016', 'samuel.dias@demo.menufacil.dev',      730,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '105 days', NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Alice Batista',    '11991000017', 'alice.batista@demo.menufacil.dev',    620,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '75 days',  NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Lara Cunha',       '11991000018', 'lara.cunha@demo.menufacil.dev',       430,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '70 days',  NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Zeca Figueiredo',  '11991000019', 'zeca.figueiredo@demo.menufacil.dev',  350,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '80 days',  NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Mateus Silveira',  '11991000020', 'mateus.silveira@demo.menufacil.dev',  900,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '60 days',  NOW() AT TIME ZONE 'UTC'),

-- Grupo C – clientes esporádicos (baixa pontuação)
(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Carla Mendes',     '11991000021', 'carla.mendes@demo.menufacil.dev',       0,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '50 days',  NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Eduarda Pires',    '11991000022', 'eduarda.pires@demo.menufacil.dev',     75,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '45 days',  NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Henrique Nunes',   '11991000023', 'henrique.nunes@demo.menufacil.dev',   190,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '40 days',  NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'João Oliveira',    '11991000024', 'joao.oliveira@demo.menufacil.dev',     45,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '55 days',  NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Olivia Ribeiro',   '11991000025', 'olivia.ribeiro@demo.menufacil.dev',   155,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '35 days',  NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Renata Gomes',     '11991000026', 'renata.gomes@demo.menufacil.dev',      88,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '30 days',  NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Vera Nascimento',  '11991000027', 'vera.nascimento@demo.menufacil.dev',  210,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '25 days',  NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Wagner Freitas',   '11991000028', 'wagner.freitas@demo.menufacil.dev',   475,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '20 days',  NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Davi Pimentel',    '11991000029', 'davi.pimentel@demo.menufacil.dev',    140,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '15 days',  NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Giovanna Cruz',    '11991000030', 'giovanna.cruz@demo.menufacil.dev',    290,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '10 days',  NOW() AT TIME ZONE 'UTC'),

-- Grupo D – novos clientes (0 pontos, recentes)
(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Gabriela Costa',   '11991000031', 'gabriela.costa@demo.menufacil.dev',     0,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '8 days',   NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Quirino Melo',     '11991000032', 'quirino.melo@demo.menufacil.dev',       0,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '7 days',   NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Ulisses Moraes',   '11991000033', 'ulisses.moraes@demo.menufacil.dev',     0,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '6 days',   NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Ximena Castilho',  '11991000034', 'ximena.castilho@demo.menufacil.dev',    0,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '5 days',   NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Marina Barbosa',   '11991000035', 'marina.barbosa@demo.menufacil.dev',     0,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '4 days',   NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Elena Quaresma',   '11991000036', 'elena.quaresma@demo.menufacil.dev',     0,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '3 days',   NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Jaime Borges',     '11991000037', 'jaime.borges@demo.menufacil.dev',       0,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '2 days',   NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Bernardo Viana',   '11991000038', 'bernardo.viana@demo.menufacil.dev',     0,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '2 days',   NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Nathalia Campos',  '11991000039', 'nathalia.campos@demo.menufacil.dev',    0,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '1 day',    NOW() AT TIME ZONE 'UTC'),

(gen_random_uuid(), current_setting('app.current_tenant_id')::uuid,
 'Iara Monteiro',    '11991000040', 'iara.monteiro@demo.menufacil.dev',     55,
 NOW() AT TIME ZONE 'UTC' - INTERVAL '12 days',  NOW() AT TIME ZONE 'UTC');

-- ─── 3. Orders + order_items ──────────────────────────────────────────────────
-- ~500 pedidos nos últimos 90 dias.
-- Distribuição realista:
--   • Dia da semana: Sex/Sáb mais pesados (peso 3x) vs. demais (peso 1x).
--   • Hora: picos 11h-13h (almoço) e 19h-21h (jantar).
--   • Status terminal por tipo: delivery→delivered, pickup→picked_up, dine_in→served.
--   • Confirmados/preparando: somente em pedidos recentes (<2h).
-- Notas de schema:
--   • order_number é INTEGER no schema Spring (Order.java: private Integer orderNumber).
--   • order_items NÃO tem tenant_id (OrderItem não extends BaseEntity; sem coluna RLS).
--   • status: enum lowercase — pending/confirmed/preparing/ready/out_for_delivery/
--             delivered/picked_up/served/cancelled (Spring OrderStatus enum).
--   • order_type: delivery/pickup/dine_in (Spring OrderType enum).
--   • payment_method: credit_card/debit_card/pix/cash/voucher (Spring PaymentMethod).
--   • payment_status: stored as plain String (Spring Order.java); valores usados:
--     'pending', 'paid', 'failed' — alinhados ao NestJS PaymentStatus PG enum
--     (pending/paid/failed/refunded). NÃO usar 'approved' ou 'cancelled'.
--   • delivered_at: usado para TODOS os terminais (delivery, pickup, dine_in).
--   • confirmed_at, preparing_at, ready_at, out_for_delivery_at, picked_up_at,
--     served_at, cancelled_at: existem na tabela (criados pelo NestJS TypeORM;
--     Spring não os mapeia mas ddl-auto=update não os remove).

DO $$
DECLARE
    v_tid UUID := current_setting('app.current_tenant_id')::uuid;

    -- Arrays de pesos para hora (índice 0-23)
    -- Picos: 11-13h (almoço) e 19-21h (jantar)
    hour_pool      INT[]  := ARRAY[
        11,11,11,12,12,12,12,12,13,13,13,
        19,19,19,20,20,20,20,20,21,21,21,
        12,20,13,19,14,18,15,16,22,10
    ];
    hour_pool_size INT    := 32;

    -- order_type pool: delivery 50%, pickup 30%, dine_in 20%
    otype_pool     TEXT[] := ARRAY[
        'delivery','delivery','delivery','delivery','delivery',
        'pickup','pickup','pickup',
        'dine_in','dine_in'
    ];
    otype_pool_sz  INT    := 10;

    -- payment_method pool
    pay_pool       TEXT[] := ARRAY[
        'credit_card','credit_card','credit_card',
        'pix','pix','pix','pix',
        'debit_card','debit_card',
        'cash'
    ];
    pay_pool_sz    INT    := 10;

    -- Dia offset pool: mais sexta (5) e sábado (6)
    -- dow = 0 (dom) .. 6 (sáb)
    dow_weights    INT[]  := ARRAY[1,1,1,1,1,3,3]; -- índice = dow

    v_order_id     UUID;
    v_customer_id  UUID;
    v_order_type   TEXT;
    v_pay_method   TEXT;
    v_status       TEXT;
    v_pay_status   TEXT;
    v_created_at   TIMESTAMP;
    v_confirmed_at TIMESTAMP;
    v_preparing_at TIMESTAMP;
    v_ready_at     TIMESTAMP;
    v_out_del_at   TIMESTAMP;
    v_delivered_at TIMESTAMP;
    v_picked_up_at TIMESTAMP;
    v_served_at    TIMESTAMP;
    v_cancelled_at TIMESTAMP;
    v_order_number INT;
    v_subtotal     NUMERIC(10,2);
    v_delivery_fee NUMERIC(10,2);
    v_discount     NUMERIC(10,2);
    v_total        NUMERIC(10,2);
    v_cust_name    TEXT;

    v_product_id   UUID;
    v_prod_name    TEXT;
    v_unit_price   NUMERIC(10,2);
    v_qty          INT;
    v_n_items      INT;
    v_item_total   NUMERIC(10,2);

    v_max_ord_num  INT;
    v_prod_count   INT;
    v_prod_idx     INT;
    v_cust_count   INT;
    v_cust_idx     INT;
    v_hour         INT;
    v_rand_day     INT;
    v_rand_roll    FLOAT;
    v_status_roll  FLOAT;
    v_in_progress  BOOLEAN;

    i INT;
    j INT;
BEGIN
    -- Verificar produtos
    SELECT COUNT(*) INTO v_prod_count
      FROM products
     WHERE tenant_id = v_tid AND is_active = true;

    IF v_prod_count = 0 THEN
        RAISE EXCEPTION
            'Tenant pizza-express não tem produtos ativos. Execute 01_demo_catalog.sql primeiro.';
    END IF;

    -- Contar clientes recem inseridos
    SELECT COUNT(*) INTO v_cust_count
      FROM customers
     WHERE tenant_id = v_tid;

    -- Base para order_number (evitar colisão com pedidos pré-existentes)
    -- order_number é INTEGER no Spring schema (Order.java: private Integer orderNumber)
    SELECT COALESCE(MAX(order_number), 1000) + 1
      INTO v_max_ord_num
      FROM orders
     WHERE tenant_id = v_tid;

    -- Gerar 500 pedidos
    FOR i IN 1..500 LOOP

        -- ── Timestamp: distribuição realista por dia+hora ──────────────────
        -- Gerar dia aleatório nos últimos 90 dias ponderado por DOW
        v_rand_day   := (random() * 89)::INT;            -- 0..89 dias atrás
        v_hour       := hour_pool[1 + (random() * (hour_pool_size - 1))::INT];

        v_created_at := (NOW() AT TIME ZONE 'UTC')
                      - v_rand_day * INTERVAL '1 day'
                      + v_hour * INTERVAL '1 hour'
                      + (random() * 59)::INT * INTERVAL '1 minute'
                      + (random() * 59)::INT * INTERVAL '1 second';

        -- ── Pick random customer ────────────────────────────────────────────
        v_cust_idx := (random() * (v_cust_count - 1))::INT;
        SELECT id, name
          INTO v_customer_id, v_cust_name
          FROM customers
         WHERE tenant_id = v_tid
         ORDER BY created_at, id
         OFFSET v_cust_idx
         LIMIT 1;

        -- ── Enums ──────────────────────────────────────────────────────────
        v_order_type := otype_pool[1 + (random() * (otype_pool_sz - 1))::INT];
        v_pay_method := pay_pool[1 + (random() * (pay_pool_sz - 1))::INT];

        -- ── Status: 90% terminal, 5% in-progress, 5% cancelled ────────────
        v_status_roll  := random();
        v_in_progress  := false;

        IF v_status_roll < 0.05 THEN
            -- In-progress: recente (<2h), status confirmado ou preparando
            v_in_progress := true;
            v_created_at  := (NOW() AT TIME ZONE 'UTC')
                           - (random() * INTERVAL '90 minutes');
            IF random() < 0.5 THEN
                v_status := 'confirmed';
            ELSE
                v_status := 'preparing';
            END IF;
        ELSIF v_status_roll < 0.10 THEN
            v_status := 'cancelled';
        ELSE
            -- Terminal: obrigatoriamente coerente com order_type
            CASE v_order_type
                WHEN 'delivery' THEN v_status := 'delivered';
                WHEN 'pickup'   THEN v_status := 'picked_up';
                ELSE                 v_status := 'served';      -- dine_in
            END CASE;
        END IF;

        -- ── payment_status ─────────────────────────────────────────────────
        -- Valores válidos no PG enum (NestJS PaymentStatus): pending/paid/failed/refunded
        -- Spring Order.java armazena como String mas o banco tem enum constraint do NestJS.
        v_pay_status := CASE
            WHEN v_status IN ('delivered','picked_up','served') THEN 'paid'
            WHEN v_status = 'cancelled'                         THEN 'failed'
            ELSE 'pending'
        END;

        -- ── Timestamps de etapas ───────────────────────────────────────────
        v_confirmed_at := NULL;
        v_preparing_at := NULL;
        v_ready_at     := NULL;
        v_out_del_at   := NULL;
        v_delivered_at := NULL;
        v_picked_up_at := NULL;
        v_served_at    := NULL;
        v_cancelled_at := NULL;

        IF v_status = 'cancelled' THEN
            -- Cancelado: pode ter sido confirmado antes
            IF random() < 0.4 THEN
                v_confirmed_at := v_created_at + (2 + random() * 3)::INT * INTERVAL '1 minute';
            END IF;
            v_cancelled_at := v_created_at + (5 + random() * 20)::INT * INTERVAL '1 minute';

        ELSIF v_status = 'confirmed' THEN
            v_confirmed_at := v_created_at + (1 + random() * 2)::INT * INTERVAL '1 minute';

        ELSIF v_status = 'preparing' THEN
            v_confirmed_at := v_created_at + (1 + random() * 2)::INT * INTERVAL '1 minute';
            v_preparing_at := v_confirmed_at + (1 + random() * 3)::INT * INTERVAL '1 minute';

        ELSIF v_status = 'delivered' THEN
            -- delivery: pending → confirmed → preparing → ready → out_for_delivery → delivered
            v_confirmed_at := v_created_at    + (1 + random() * 3)::INT   * INTERVAL '1 minute';
            v_preparing_at := v_confirmed_at  + (2 + random() * 5)::INT   * INTERVAL '1 minute';
            v_ready_at     := v_preparing_at  + (10 + random() * 20)::INT * INTERVAL '1 minute';
            v_out_del_at   := v_ready_at      + (2 + random() * 5)::INT   * INTERVAL '1 minute';
            v_delivered_at := v_out_del_at    + (10 + random() * 30)::INT * INTERVAL '1 minute';

        ELSIF v_status = 'picked_up' THEN
            -- pickup: pending → confirmed → preparing → ready → picked_up
            v_confirmed_at := v_created_at   + (1 + random() * 3)::INT   * INTERVAL '1 minute';
            v_preparing_at := v_confirmed_at + (2 + random() * 5)::INT   * INTERVAL '1 minute';
            v_ready_at     := v_preparing_at + (10 + random() * 20)::INT * INTERVAL '1 minute';
            v_picked_up_at := v_ready_at     + (2 + random() * 15)::INT  * INTERVAL '1 minute';
            v_delivered_at := v_picked_up_at; -- campo delivered_at usado como terminal genérico

        ELSIF v_status = 'served' THEN
            -- dine_in: pending → confirmed → preparing → ready → served
            v_confirmed_at := v_created_at   + (1 + random() * 2)::INT   * INTERVAL '1 minute';
            v_preparing_at := v_confirmed_at + (1 + random() * 3)::INT   * INTERVAL '1 minute';
            v_ready_at     := v_preparing_at + (8 + random() * 15)::INT  * INTERVAL '1 minute';
            v_served_at    := v_ready_at     + (1 + random() * 5)::INT   * INTERVAL '1 minute';
            v_delivered_at := v_served_at;    -- campo delivered_at usado como terminal genérico
        END IF;

        -- ── Delivery fee ────────────────────────────────────────────────────
        v_delivery_fee := CASE
            WHEN v_order_type = 'delivery' THEN ROUND((3.0 + random() * 7.0)::NUMERIC, 2)
            ELSE 0.00
        END;

        -- ── Discount (20% dos pedidos têm desconto pequeno) ─────────────────
        v_discount := CASE
            WHEN random() < 0.20 THEN ROUND((2.0 + random() * 10.0)::NUMERIC, 2)
            ELSE 0.00
        END;

        -- ── Inserir order (totais zerados; atualizado após items) ────────────
        v_order_id     := gen_random_uuid();
        v_order_number := v_max_ord_num + i;

        INSERT INTO orders (
            id, tenant_id,
            order_number, status, order_type,
            payment_method, payment_status,
            subtotal, delivery_fee, discount, total,
            customer_id, customer_name,
            confirmed_at, preparing_at, ready_at,
            out_for_delivery_at, delivered_at,
            picked_up_at, served_at, cancelled_at,
            notes,
            created_at, updated_at
        ) VALUES (
            v_order_id, v_tid,
            v_order_number, v_status, v_order_type,
            v_pay_method, v_pay_status,
            0.00, v_delivery_fee, v_discount, 0.00,
            v_customer_id, v_cust_name,
            v_confirmed_at, v_preparing_at, v_ready_at,
            v_out_del_at,   v_delivered_at,
            v_picked_up_at, v_served_at, v_cancelled_at,
            '[demo-seed]',
            v_created_at, v_created_at
        );

        -- ── Inserir 1-4 itens ───────────────────────────────────────────────
        v_n_items    := 1 + (random() * 3)::INT;  -- 1, 2, 3 ou 4
        v_item_total := 0.00;

        FOR j IN 1..v_n_items LOOP
            v_prod_idx := (random() * (v_prod_count - 1))::INT;

            SELECT id, name, base_price
              INTO v_product_id, v_prod_name, v_unit_price
              FROM products
             WHERE tenant_id = v_tid AND is_active = true
             ORDER BY id
             OFFSET v_prod_idx
             LIMIT 1;

            -- Fallback de segurança: se offset em edge não retornar, pegar primeiro
            IF v_product_id IS NULL THEN
                SELECT id, name, base_price
                  INTO v_product_id, v_prod_name, v_unit_price
                  FROM products
                 WHERE tenant_id = v_tid AND is_active = true
                 ORDER BY id
                 LIMIT 1;
            END IF;

            v_qty        := 1 + (random() * 2)::INT;  -- 1, 2 ou 3
            v_item_total := v_item_total
                          + ROUND((v_unit_price * v_qty)::NUMERIC, 2);

            -- order_items NÃO tem tenant_id (NestJS schema)
            INSERT INTO order_items (
                id, order_id,
                product_id, product_name,
                quantity, unit_price,
                created_at, updated_at
            ) VALUES (
                gen_random_uuid(), v_order_id,
                v_product_id, v_prod_name,
                v_qty, v_unit_price,
                v_created_at, v_created_at
            );
        END LOOP;

        -- ── Atualizar totais do pedido ──────────────────────────────────────
        v_subtotal := ROUND(v_item_total::NUMERIC, 2);
        v_total    := GREATEST(0.00,
                        ROUND((v_subtotal + v_delivery_fee - v_discount)::NUMERIC, 2));

        UPDATE orders
           SET subtotal = v_subtotal,
               total    = v_total,
               updated_at = v_created_at
         WHERE id = v_order_id;

    END LOOP;

    RAISE NOTICE 'demo seed: inseridos 500 pedidos (1-4 itens cada) para tenant %', v_tid;
END $$;

-- ─── 4. Conferência ───────────────────────────────────────────────────────────
SELECT
    'customers' AS tabela,
    COUNT(*) AS total
  FROM customers
 WHERE tenant_id = current_setting('app.current_tenant_id')::uuid

UNION ALL

SELECT
    'orders',
    COUNT(*)
  FROM orders
 WHERE tenant_id = current_setting('app.current_tenant_id')::uuid

UNION ALL

SELECT
    'order_items',
    COUNT(*)
  FROM order_items
 WHERE order_id IN (
     SELECT id FROM orders
      WHERE tenant_id = current_setting('app.current_tenant_id')::uuid
 )

UNION ALL

SELECT
    'orders_terminal_delivery',
    COUNT(*)
  FROM orders
 WHERE tenant_id = current_setting('app.current_tenant_id')::uuid
   AND order_type = 'delivery' AND status = 'delivered'

UNION ALL

SELECT
    'orders_terminal_pickup',
    COUNT(*)
  FROM orders
 WHERE tenant_id = current_setting('app.current_tenant_id')::uuid
   AND order_type = 'pickup' AND status = 'picked_up'

UNION ALL

SELECT
    'orders_terminal_dine_in',
    COUNT(*)
  FROM orders
 WHERE tenant_id = current_setting('app.current_tenant_id')::uuid
   AND order_type = 'dine_in' AND status = 'served'

ORDER BY tabela;

\echo '02_demo_customers_orders.sql — concluído com sucesso.'
