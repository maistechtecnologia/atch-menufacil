-- =============================================================================
-- DEV SEED — Large order dataset for pizza-express tenant
-- Purpose : stress-test AI insights (sales + loyalty) and order flow UI.
-- Volume  : ~40 customers, ~500 orders (90-day window), 1-4 items each.
--
-- HOW TO RUN (from repo root):
--   docker compose exec -T postgres \
--     psql -U menufacil -d menufacil \
--     < apps/api-java/src/main/resources/db/seed/dev_seed_orders.sql
--
-- CLEANUP (safe re-run):
--   DELETE FROM order_items WHERE order_id IN
--     (SELECT id FROM orders WHERE notes = '[dev-seed]');
--   DELETE FROM orders    WHERE notes = '[dev-seed]';
--   DELETE FROM customers WHERE email LIKE '%@seed.menufacil.dev';
--
-- NOTES:
--   • RLS satisfied via SET app.current_tenant_id = '<tenant-uuid>'.
--   • created_at timestamps are UTC (consistent with Spring @CreationTimestamp
--     which runs on a UTC JVM in containers).
--   • Requires pizza-express tenant to exist and have >= 1 active product.
-- =============================================================================

-- ---- 0. Resolve tenant and set RLS session variable -------------------------
DO $$
DECLARE
    v_tid UUID;
BEGIN
    SELECT id INTO v_tid FROM tenants WHERE slug = 'pizza-express';
    IF v_tid IS NULL THEN
        RAISE EXCEPTION
            'Tenant pizza-express not found. Create it via the admin UI or seed tenants first.';
    END IF;
    PERFORM set_config('app.current_tenant_id', v_tid::text, false);
    PERFORM set_config('seed.tenant_id',        v_tid::text, false);
    RAISE NOTICE 'pizza-express tenant_id = %', v_tid;
END $$;

-- ---- 1. Customers (40 synthetic) -------------------------------------------
INSERT INTO customers (
    id, tenant_id, version, created_at, updated_at,
    name, email, phone, loyalty_points
)
SELECT
    gen_random_uuid(),
    current_setting('seed.tenant_id')::uuid,
    0,
    NOW() AT TIME ZONE 'UTC' - (random() * INTERVAL '180 days'),
    NOW() AT TIME ZONE 'UTC',
    t.cname, t.email, t.phone, t.points
FROM (VALUES
    ('Ana Lima',         'ana.lima@seed.menufacil.dev',         '11999000001', 850),
    ('Bruno Santos',     'bruno.santos@seed.menufacil.dev',     '11999000002', 320),
    ('Carla Mendes',     'carla.mendes@seed.menufacil.dev',     '11999000003', 0),
    ('Diego Rocha',      'diego.rocha@seed.menufacil.dev',      '11999000004', 1240),
    ('Eduarda Pires',    'eduarda.pires@seed.menufacil.dev',    '11999000005', 75),
    ('Felipe Alves',     'felipe.alves@seed.menufacil.dev',     '11999000006', 560),
    ('Gabriela Costa',   'gabriela.costa@seed.menufacil.dev',   '11999000007', 0),
    ('Henrique Nunes',   'henrique.nunes@seed.menufacil.dev',   '11999000008', 190),
    ('Isabela Ferreira', 'isabela.ferreira@seed.menufacil.dev', '11999000009', 930),
    ('João Oliveira',    'joao.oliveira@seed.menufacil.dev',    '11999000010', 45),
    ('Karen Souza',      'karen.souza@seed.menufacil.dev',      '11999000011', 2100),
    ('Lucas Cardoso',    'lucas.cardoso@seed.menufacil.dev',    '11999000012', 410),
    ('Marina Barbosa',   'marina.barbosa@seed.menufacil.dev',   '11999000013', 0),
    ('Nicolas Araújo',   'nicolas.araujo@seed.menufacil.dev',   '11999000014', 680),
    ('Olivia Ribeiro',   'olivia.ribeiro@seed.menufacil.dev',   '11999000015', 155),
    ('Pedro Correia',    'pedro.correia@seed.menufacil.dev',    '11999000016', 3200),
    ('Quirino Melo',     'quirino.melo@seed.menufacil.dev',     '11999000017', 0),
    ('Renata Gomes',     'renata.gomes@seed.menufacil.dev',     '11999000018', 88),
    ('Samuel Dias',      'samuel.dias@seed.menufacil.dev',      '11999000019', 730),
    ('Tatiana Luz',      'tatiana.luz@seed.menufacil.dev',      '11999000020', 1500),
    ('Ulisses Moraes',   'ulisses.moraes@seed.menufacil.dev',   '11999000021', 0),
    ('Vera Nascimento',  'vera.nascimento@seed.menufacil.dev',  '11999000022', 210),
    ('Wagner Freitas',   'wagner.freitas@seed.menufacil.dev',   '11999000023', 475),
    ('Ximena Castilho',  'ximena.castilho@seed.menufacil.dev',  '11999000024', 0),
    ('Yasmin Tavares',   'yasmin.tavares@seed.menufacil.dev',   '11999000025', 1050),
    ('Zeca Figueiredo',  'zeca.figueiredo@seed.menufacil.dev',  '11999000026', 350),
    ('Alice Batista',    'alice.batista@seed.menufacil.dev',    '11999000027', 620),
    ('Bernardo Viana',   'bernardo.viana@seed.menufacil.dev',   '11999000028', 0),
    ('Camila Leal',      'camila.leal@seed.menufacil.dev',      '11999000029', 980),
    ('Davi Pimentel',    'davi.pimentel@seed.menufacil.dev',    '11999000030', 140),
    ('Elena Quaresma',   'elena.quaresma@seed.menufacil.dev',   '11999000031', 0),
    ('Fábio Andrade',    'fabio.andrade@seed.menufacil.dev',    '11999000032', 770),
    ('Giovanna Cruz',    'giovanna.cruz@seed.menufacil.dev',    '11999000033', 290),
    ('Heitor Macedo',    'heitor.macedo@seed.menufacil.dev',    '11999000034', 1880),
    ('Iara Monteiro',    'iara.monteiro@seed.menufacil.dev',    '11999000035', 55),
    ('Jaime Borges',     'jaime.borges@seed.menufacil.dev',     '11999000036', 0),
    ('Lara Cunha',       'lara.cunha@seed.menufacil.dev',       '11999000037', 430),
    ('Mateus Silveira',  'mateus.silveira@seed.menufacil.dev',  '11999000038', 900),
    ('Nathalia Campos',  'nathalia.campos@seed.menufacil.dev',  '11999000039', 0),
    ('Oscar Prado',      'oscar.prado@seed.menufacil.dev',      '11999000040', 1670)
) AS t(cname, email, phone, points);
-- NOTE: if customers.email has a UNIQUE constraint in your schema, add ON CONFLICT (email) DO NOTHING above.
-- The NestJS-era schema may or may not have that constraint; check before re-running.

-- ---- 2. Orders + order_items ------------------------------------------------
-- Uses a PL/pgSQL block with temp tables to avoid unsupported TYPE..IS RECORD syntax.
-- Generates 500 orders with realistic time distribution.

DO $$
DECLARE
    v_tid           UUID    := current_setting('seed.tenant_id')::uuid;

    -- Hour pool: weighted toward 11-13h (lunch) and 19-21h (dinner)
    hour_pool       INT[]   := ARRAY[
        11,11,12,12,12,13,13,
        19,19,20,20,20,21,21,
        12,20,13,19,14,18,15,
        16,17,22,10,14,18,15
    ];
    hour_pool_size  INT     := 28;

    order_types     TEXT[]  := ARRAY['delivery','delivery','delivery','pickup','pickup','dine_in'];
    pay_methods     TEXT[]  := ARRAY['credit_card','credit_card','pix','pix','debit_card','cash'];
    -- heavily weighted toward completed statuses
    status_pool     TEXT[]  := ARRAY[
        'delivered','delivered','delivered','delivered','delivered',
        'picked_up','picked_up','picked_up',
        'served','served',
        'cancelled',
        'confirmed','preparing'
    ];
    status_pool_sz  INT     := 13;

    v_order_id      UUID;
    v_customer_id   UUID;
    v_order_type    TEXT;
    v_pay_method    TEXT;
    v_status        TEXT;
    v_pay_status    TEXT;
    v_created_at    TIMESTAMP;
    v_delivered_at  TIMESTAMP;
    v_order_number  INT;
    v_subtotal      NUMERIC(10,2);
    v_delivery_fee  NUMERIC(10,2);
    v_discount      NUMERIC(10,2);
    v_total         NUMERIC(10,2);
    v_customer_name TEXT;

    v_product_id    UUID;
    v_product_name  TEXT;
    v_unit_price    NUMERIC(10,2);
    v_qty           INT;
    v_n_items       INT;
    v_item_subtotal NUMERIC(10,2);

    v_max_order_num INT;
    v_prod_count    INT;
    v_prod_idx      INT;
    v_cust_count    INT;
    v_cust_idx      INT;
    v_hour          INT;

    i               INT;
    j               INT;
BEGIN
    -- Count available products
    SELECT COUNT(*) INTO v_prod_count
    FROM products
    WHERE tenant_id = v_tid AND is_active = true;

    IF v_prod_count = 0 THEN
        RAISE EXCEPTION 'Tenant pizza-express has no active products. Add products via the admin UI first.';
    END IF;

    -- Count available customers (including just-inserted seed customers)
    SELECT COUNT(*) INTO v_cust_count
    FROM customers
    WHERE tenant_id = v_tid;

    -- Base order_number to avoid collisions with pre-existing orders
    SELECT COALESCE(MAX(order_number), 0)
    INTO v_max_order_num
    FROM orders
    WHERE tenant_id = v_tid;

    -- Generate 500 orders
    FOR i IN 1..500 LOOP

        -- Pick a random created_at in the last 90 days with realistic hour distribution
        v_hour       := hour_pool[1 + (random() * (hour_pool_size - 1))::INT];
        v_created_at := (NOW() AT TIME ZONE 'UTC')
                      - (random() * 90)::INT * INTERVAL '1 day'
                      - (23 - v_hour) * INTERVAL '1 hour'
                      + (random() * 59)::INT * INTERVAL '1 minute';

        -- Pick random customer
        v_cust_idx := 1 + (random() * (v_cust_count - 1))::INT;
        SELECT id, name
          INTO v_customer_id, v_customer_name
          FROM customers
         WHERE tenant_id = v_tid
         ORDER BY id   -- stable ordering so OFFSET works deterministically
         OFFSET v_cust_idx - 1
         LIMIT 1;

        -- Pick enums
        v_order_type := order_types[1 + (random() * 5)::INT];
        v_pay_method := pay_methods[1 + (random() * 5)::INT];
        v_status     := status_pool[1 + (random() * (status_pool_sz - 1))::INT];

        -- In-progress orders should be very recent
        IF v_status IN ('confirmed', 'preparing') THEN
            v_created_at := (NOW() AT TIME ZONE 'UTC') - (random() * INTERVAL '2 hours');
        END IF;

        v_pay_status := CASE
            WHEN v_status IN ('delivered','picked_up','served') THEN 'approved'
            WHEN v_status = 'cancelled'                         THEN 'cancelled'
            ELSE 'pending'
        END;

        -- Terminal delivery timestamp
        IF v_status IN ('delivered','picked_up','served') THEN
            v_delivered_at := v_created_at + (15 + (random() * 45)::INT) * INTERVAL '1 minute';
        ELSE
            v_delivered_at := NULL;
        END IF;

        -- Delivery fee only for delivery orders
        v_delivery_fee := CASE
            WHEN v_order_type = 'delivery' THEN ROUND((3 + random() * 7)::NUMERIC, 2)
            ELSE 0.00
        END;

        -- 20% chance of a small discount
        v_discount := CASE
            WHEN random() < 0.2 THEN ROUND((2 + random() * 10)::NUMERIC, 2)
            ELSE 0.00
        END;

        -- Insert order with zeroed totals (updated after items)
        v_order_id     := gen_random_uuid();
        v_order_number := v_max_order_num + i;

        INSERT INTO orders (
            id, tenant_id, version,
            created_at, updated_at,
            order_number,
            status, order_type,
            payment_method, payment_status,
            subtotal, delivery_fee, discount, total,
            customer_id, customer_name,
            delivered_at,
            notes
        ) VALUES (
            v_order_id, v_tid, 0,
            v_created_at, v_created_at,
            v_order_number,
            v_status, v_order_type,
            v_pay_method, v_pay_status,
            0.00, v_delivery_fee, v_discount, 0.00,
            v_customer_id, v_customer_name,
            v_delivered_at,
            '[dev-seed]'
        );

        -- Insert 1–4 items for this order
        v_n_items       := 1 + (random() * 3)::INT;
        v_item_subtotal := 0.00;

        FOR j IN 1..v_n_items LOOP
            -- Random product offset
            v_prod_idx := (random() * (v_prod_count - 1))::INT;

            SELECT id, name, base_price
              INTO v_product_id, v_product_name, v_unit_price
              FROM products
             WHERE tenant_id = v_tid AND is_active = true
             ORDER BY id
             OFFSET v_prod_idx
             LIMIT 1;

            v_qty           := 1 + (random() * 3)::INT;
            v_item_subtotal := v_item_subtotal + ROUND((v_unit_price * v_qty)::NUMERIC, 2);

            INSERT INTO order_items (
                id, order_id,
                created_at, updated_at,
                product_id, product_name,
                quantity, unit_price
            ) VALUES (
                gen_random_uuid(), v_order_id,
                v_created_at, v_created_at,
                v_product_id, v_product_name,
                v_qty, v_unit_price
            );
        END LOOP;

        -- Back-fill order totals
        v_subtotal := ROUND(v_item_subtotal::NUMERIC, 2);
        v_total    := GREATEST(0.00, ROUND((v_subtotal + v_delivery_fee - v_discount)::NUMERIC, 2));

        UPDATE orders
           SET subtotal = v_subtotal,
               total    = v_total
         WHERE id = v_order_id;

    END LOOP;

    RAISE NOTICE 'dev_seed_orders: inserted 500 orders with 1-4 items each for tenant %', v_tid;
END $$;
