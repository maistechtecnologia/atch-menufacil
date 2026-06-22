-- =============================================================================
-- DEMO SEED — Catálogo completo para o tenant pizza-express
-- Agente A: 01_demo_catalog.sql
--
-- HOW TO RUN (from repo root):
--   docker compose exec -T postgres psql -U menufacil -d menufacil \
--     < apps/api-java/src/main/resources/db/seed/01_demo_catalog.sql
--
-- NOTAS:
--   • Re-runnable: apaga dados do tenant antes de inserir (na ordem FK-safe).
--   • RLS satisfeita via set_config + tenant_id explícito em todo INSERT.
--   • created_at em UTC.
--   • Requer que o tenant pizza-express já exista (criado via admin UI ou seed tenants).
--   • Deve ser executado ANTES de 02_demo_customers_orders.sql e 03_demo_engagement.sql.
-- =============================================================================

-- ---- 0. Resolve tenant e seta variável de sessão (RLS) ----------------------
DO $$
DECLARE
    v_tid UUID;
BEGIN
    SELECT id INTO v_tid FROM tenants WHERE slug = 'pizza-express';
    IF v_tid IS NULL THEN
        RAISE EXCEPTION
            'Tenant pizza-express não encontrado. Crie-o via admin UI antes de rodar este seed.';
    END IF;
    PERFORM set_config('app.current_tenant_id', v_tid::text, false);
    PERFORM set_config('seed.tenant_id',        v_tid::text, false);
    RAISE NOTICE 'pizza-express tenant_id = %', v_tid;
END $$;

-- ---- 1. CLEANUP (FK-safe: do mais filho pro mais pai) -----------------------
-- product_extra_groups (junção N:M)
DELETE FROM product_extra_groups
WHERE tenant_id = current_setting('seed.tenant_id')::uuid;

-- product_variations
DELETE FROM product_variations
WHERE tenant_id = current_setting('seed.tenant_id')::uuid;

-- extras (filhos de extra_groups)
DELETE FROM extras
WHERE tenant_id = current_setting('seed.tenant_id')::uuid;

-- extra_groups
DELETE FROM extra_groups
WHERE tenant_id = current_setting('seed.tenant_id')::uuid;

-- products
DELETE FROM products
WHERE tenant_id = current_setting('seed.tenant_id')::uuid;

-- categories
DELETE FROM categories
WHERE tenant_id = current_setting('seed.tenant_id')::uuid;

RAISE NOTICE 'Catálogo anterior do pizza-express removido.';

-- =============================================================================
-- ---- 2. CATEGORIES (8 categorias) ------------------------------------------
-- =============================================================================
INSERT INTO categories (id, tenant_id, version, created_at, updated_at, name, description, image_url, sort_order, is_active)
VALUES
  -- Pizzas Salgadas
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizzas Salgadas', 'Nossas pizzas tradicionais e especiais', NULL, 1, TRUE),

  -- Pizzas Doces
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizzas Doces', 'Irresistíveis pizzas de sobremesa', NULL, 2, TRUE),

  -- Massas
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Massas', 'Massas artesanais com molhos especiais', NULL, 3, TRUE),

  -- Entradas
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Entradas', 'Petiscos e aperitivos para começar bem', NULL, 4, TRUE),

  -- Bebidas
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Bebidas', 'Refrigerantes, sucos e cervejas geladas', NULL, 5, TRUE),

  -- Sobremesas
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Sobremesas', 'Finalize com nossas deliciosas sobremesas', NULL, 6, TRUE),

  -- Combos
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Combos', 'Combinações especiais com desconto', NULL, 7, TRUE),

  -- Promoções
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Promoções', 'Ofertas e destaques da semana', NULL, 8, TRUE);

-- =============================================================================
-- ---- 3. PRODUCTS (51 produtos) ---------------------------------------------
-- =============================================================================
-- Estratégia: category_id resolvido por subquery (nome + tenant_id).
-- variation_type = 'size' para produtos com variações de tamanho.
-- min_variations / max_variations controlam quantas variações o cliente DEVE/PODE escolher.
-- dietary_tags: jsonb array de strings.

-- ---- 3a. Pizzas Salgadas (15 pizzas) ----------------------------------------
INSERT INTO products (id, tenant_id, version, created_at, updated_at, name, description, base_price, image_url, is_active, sort_order, category_id, dietary_tags, variation_type, min_variations, max_variations)
VALUES
  -- Margherita
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizza Margherita',
   'Molho de tomate, mussarela fior di latte, manjericão fresco e azeite extra virgem',
   45.90, NULL, TRUE, 1,
   (SELECT id FROM categories WHERE name = 'Pizzas Salgadas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano"]'::jsonb, 'size', 1, 1),

  -- Calabresa
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizza Calabresa',
   'Molho de tomate, mussarela, calabresa fatiada, cebola e azeitonas',
   49.90, NULL, TRUE, 2,
   (SELECT id FROM categories WHERE name = 'Pizzas Salgadas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '[]'::jsonb, 'size', 1, 1),

  -- Frango com Catupiry
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizza Frango com Catupiry',
   'Molho de tomate, mussarela, frango desfiado temperado e catupiry cremoso',
   52.90, NULL, TRUE, 3,
   (SELECT id FROM categories WHERE name = 'Pizzas Salgadas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '[]'::jsonb, 'size', 1, 1),

  -- Quatro Queijos
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizza Quatro Queijos',
   'Molho branco, mussarela, parmesão, provolone e gorgonzola',
   57.90, NULL, TRUE, 4,
   (SELECT id FROM categories WHERE name = 'Pizzas Salgadas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano"]'::jsonb, 'size', 1, 1),

  -- Portuguesa
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizza Portuguesa',
   'Molho de tomate, mussarela, presunto, ovos, cebola, ervilha e azeitonas',
   51.90, NULL, TRUE, 5,
   (SELECT id FROM categories WHERE name = 'Pizzas Salgadas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '[]'::jsonb, 'size', 1, 1),

  -- Pepperoni
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizza Pepperoni',
   'Molho de tomate, mussarela farta e pepperoni premium importado',
   59.90, NULL, TRUE, 6,
   (SELECT id FROM categories WHERE name = 'Pizzas Salgadas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '[]'::jsonb, 'size', 1, 1),

  -- Napolitana
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizza Napolitana',
   'Molho de tomate, mussarela, tomate fresco, alho, manjericão e azeite',
   48.90, NULL, TRUE, 7,
   (SELECT id FROM categories WHERE name = 'Pizzas Salgadas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano"]'::jsonb, 'size', 1, 1),

  -- Nordestina
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizza Nordestina',
   'Molho de tomate, mussarela, carne seca desfiada, cebola caramelizada e queijo coalho',
   61.90, NULL, TRUE, 8,
   (SELECT id FROM categories WHERE name = 'Pizzas Salgadas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '[]'::jsonb, 'size', 1, 1),

  -- Atum
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizza de Atum',
   'Molho de tomate, mussarela, atum em pedaços, cebola roxa e alcaparras',
   54.90, NULL, TRUE, 9,
   (SELECT id FROM categories WHERE name = 'Pizzas Salgadas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '[]'::jsonb, 'size', 1, 1),

  -- Vegetariana
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizza Vegetariana',
   'Molho de tomate, mussarela, abobrinha, berinjela, pimentão, cogumelo e tomate seco',
   53.90, NULL, TRUE, 10,
   (SELECT id FROM categories WHERE name = 'Pizzas Salgadas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano", "sem_carne"]'::jsonb, 'size', 1, 1),

  -- Bacon Especial
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizza Bacon Especial',
   'Molho de tomate, mussarela, bacon crocante, cheddar e cebolinha',
   56.90, NULL, TRUE, 11,
   (SELECT id FROM categories WHERE name = 'Pizzas Salgadas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '[]'::jsonb, 'size', 1, 1),

  -- Frutos do Mar
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizza Frutos do Mar',
   'Molho branco, mussarela, camarão, lula, mariscos e salmão temperado',
   74.90, NULL, TRUE, 12,
   (SELECT id FROM categories WHERE name = 'Pizzas Salgadas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '[]'::jsonb, 'size', 1, 1),

  -- Brócolis com Bacon
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizza Brócolis com Bacon',
   'Molho de tomate, mussarela, brócolis salteado, bacon e alho torrado',
   50.90, NULL, TRUE, 13,
   (SELECT id FROM categories WHERE name = 'Pizzas Salgadas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '[]'::jsonb, 'size', 1, 1),

  -- Abobrinha com Gorgonzola
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizza Abobrinha com Gorgonzola',
   'Molho branco, abobrinha grelhada, gorgonzola, nozes e mel',
   63.90, NULL, TRUE, 14,
   (SELECT id FROM categories WHERE name = 'Pizzas Salgadas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano"]'::jsonb, 'size', 1, 1),

  -- Strogonoff de Frango
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizza Strogonoff de Frango',
   'Cobertura cremosa de strogonoff de frango, mussarela e batata palha',
   58.90, NULL, TRUE, 15,
   (SELECT id FROM categories WHERE name = 'Pizzas Salgadas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '[]'::jsonb, 'size', 1, 1);

-- ---- 3b. Pizzas Doces (6 pizzas) --------------------------------------------
INSERT INTO products (id, tenant_id, version, created_at, updated_at, name, description, base_price, image_url, is_active, sort_order, category_id, dietary_tags, variation_type, min_variations, max_variations)
VALUES
  -- Chocolate com Morango
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizza Chocolate com Morango',
   'Creme de chocolate ao leite, morangos frescos e açúcar de confeiteiro',
   44.90, NULL, TRUE, 1,
   (SELECT id FROM categories WHERE name = 'Pizzas Doces' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano"]'::jsonb, 'size', 1, 1),

  -- Nutella com Banana
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizza Nutella com Banana',
   'Generosa camada de Nutella, banana fatiada e granola crocante',
   47.90, NULL, TRUE, 2,
   (SELECT id FROM categories WHERE name = 'Pizzas Doces' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano"]'::jsonb, 'size', 1, 1),

  -- Romeu e Julieta
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizza Romeu e Julieta',
   'Goiabada cremosa e queijo mussarela — a combinação clássica brasileira',
   41.90, NULL, TRUE, 3,
   (SELECT id FROM categories WHERE name = 'Pizzas Doces' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano"]'::jsonb, 'size', 1, 1),

  -- Prestigio
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizza Prestígio',
   'Creme de chocolate, coco ralado e leite condensado',
   43.90, NULL, TRUE, 4,
   (SELECT id FROM categories WHERE name = 'Pizzas Doces' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano"]'::jsonb, 'size', 1, 1),

  -- Churros
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizza Churros',
   'Doce de leite, canela, açúcar e calda de chocolate',
   46.90, NULL, TRUE, 5,
   (SELECT id FROM categories WHERE name = 'Pizzas Doces' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano"]'::jsonb, 'size', 1, 1),

  -- Frutas Vermelhas
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizza Frutas Vermelhas',
   'Creme de baunilha, mix de frutas vermelhas frescas e mel',
   49.90, NULL, TRUE, 6,
   (SELECT id FROM categories WHERE name = 'Pizzas Doces' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano"]'::jsonb, 'size', 1, 1);

-- ---- 3c. Massas (6 pratos) --------------------------------------------------
INSERT INTO products (id, tenant_id, version, created_at, updated_at, name, description, base_price, image_url, is_active, sort_order, category_id, dietary_tags, variation_type, min_variations, max_variations)
VALUES
  -- Espaguete Carbonara
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Espaguete Carbonara',
   'Espaguete al dente, bacon, gema de ovo, parmesão e pimenta-do-reino',
   38.90, NULL, TRUE, 1,
   (SELECT id FROM categories WHERE name = 'Massas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '[]'::jsonb, NULL, 0, 0),

  -- Penne ao Molho Bolonhesa
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Penne à Bolonhesa',
   'Penne com ragù de carne moída, tomate pelado e ervas frescas',
   36.90, NULL, TRUE, 2,
   (SELECT id FROM categories WHERE name = 'Massas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '[]'::jsonb, NULL, 0, 0),

  -- Lasanha Tradicional
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Lasanha Tradicional',
   'Camadas de massa fresca, molho bolonhesa, molho branco e parmesão gratinado',
   42.90, NULL, TRUE, 3,
   (SELECT id FROM categories WHERE name = 'Massas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '[]'::jsonb, NULL, 0, 0),

  -- Fettuccine Alfredo
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Fettuccine Alfredo',
   'Fettuccine com manteiga, creme de leite e parmesão — clássico italiano',
   37.90, NULL, TRUE, 4,
   (SELECT id FROM categories WHERE name = 'Massas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano"]'::jsonb, NULL, 0, 0),

  -- Nhoque ao Sugo
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Nhoque ao Sugo',
   'Nhoque de batata artesanal com molho de tomate fresco e manjericão',
   35.90, NULL, TRUE, 5,
   (SELECT id FROM categories WHERE name = 'Massas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano"]'::jsonb, NULL, 0, 0),

  -- Rigatoni ao Pesto
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Rigatoni ao Pesto',
   'Rigatoni com pesto de manjericão, pinoli torrados e parmesão ralado',
   39.90, NULL, TRUE, 6,
   (SELECT id FROM categories WHERE name = 'Massas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano"]'::jsonb, NULL, 0, 0);

-- ---- 3d. Entradas (7 itens) -------------------------------------------------
INSERT INTO products (id, tenant_id, version, created_at, updated_at, name, description, base_price, image_url, is_active, sort_order, category_id, dietary_tags, variation_type, min_variations, max_variations)
VALUES
  -- Bruschetta Clássica
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Bruschetta Clássica',
   'Pão italiano tostado com tomate, alho, manjericão e azeite extra virgem (4 un)',
   24.90, NULL, TRUE, 1,
   (SELECT id FROM categories WHERE name = 'Entradas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano"]'::jsonb, NULL, 0, 0),

  -- Tábua de Frios
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Tábua de Frios',
   'Presunto, salame, queijo prato, queijo meia-cura, azeitonas e torradinhas',
   39.90, NULL, TRUE, 2,
   (SELECT id FROM categories WHERE name = 'Entradas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '[]'::jsonb, NULL, 0, 0),

  -- Bolinha de Queijo
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Bolinha de Queijo',
   'Bolinhas crocantes recheadas com queijo mussarela — 8 unidades',
   22.90, NULL, TRUE, 3,
   (SELECT id FROM categories WHERE name = 'Entradas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano"]'::jsonb, NULL, 0, 0),

  -- Calabresa Acebolada
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Calabresa Acebolada',
   'Linguiça calabresa grelhada fatiada com cebola caramelizada e azeite',
   29.90, NULL, TRUE, 4,
   (SELECT id FROM categories WHERE name = 'Entradas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '[]'::jsonb, NULL, 0, 0),

  -- Calamari Fritto
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Calamari Fritto',
   'Anéis de lula empanados e fritos com aioli de limão',
   34.90, NULL, TRUE, 5,
   (SELECT id FROM categories WHERE name = 'Entradas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '[]'::jsonb, NULL, 0, 0),

  -- Pão de Alho Especial
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pão de Alho Especial',
   'Pão italiano recheado com manteiga de alho e ervas, gratinado com mussarela',
   19.90, NULL, TRUE, 6,
   (SELECT id FROM categories WHERE name = 'Entradas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano"]'::jsonb, NULL, 0, 0),

  -- Coxinha de Frango
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Coxinha de Frango',
   'Coxinhas artesanais recheadas com frango desfiado e cream cheese (4 un)',
   21.90, NULL, TRUE, 7,
   (SELECT id FROM categories WHERE name = 'Entradas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '[]'::jsonb, NULL, 0, 0);

-- ---- 3e. Bebidas (9 itens) --------------------------------------------------
INSERT INTO products (id, tenant_id, version, created_at, updated_at, name, description, base_price, image_url, is_active, sort_order, category_id, dietary_tags, variation_type, min_variations, max_variations)
VALUES
  -- Refrigerante
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Refrigerante',
   'Coca-Cola, Guaraná, Sprite ou Fanta — lata 350ml ou garrafa 600ml/2L',
   6.90, NULL, TRUE, 1,
   (SELECT id FROM categories WHERE name = 'Bebidas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegano"]'::jsonb, 'size', 1, 1),

  -- Suco Natural
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Suco Natural',
   'Laranja, limão, abacaxi, manga ou goiaba — feito na hora',
   12.90, NULL, TRUE, 2,
   (SELECT id FROM categories WHERE name = 'Bebidas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegano", "sem_gluten"]'::jsonb, 'size', 1, 1),

  -- Água Mineral
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Água Mineral',
   'Água mineral natural ou com gás',
   4.90, NULL, TRUE, 3,
   (SELECT id FROM categories WHERE name = 'Bebidas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegano", "sem_gluten"]'::jsonb, 'size', 1, 1),

  -- Cerveja Artesanal
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Cerveja Artesanal',
   'Seleção de cervejas artesanais locais — lata 350ml',
   16.90, NULL, TRUE, 4,
   (SELECT id FROM categories WHERE name = 'Bebidas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '[]'::jsonb, NULL, 0, 0),

  -- Vinho da Casa (taça)
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Vinho da Casa',
   'Tinto ou branco — taça 150ml',
   18.90, NULL, TRUE, 5,
   (SELECT id FROM categories WHERE name = 'Bebidas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegano"]'::jsonb, NULL, 0, 0),

  -- Limonada Suíça
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Limonada Suíça',
   'Limão, leite condensado, creme de leite e gelo — 500ml',
   14.90, NULL, TRUE, 6,
   (SELECT id FROM categories WHERE name = 'Bebidas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano"]'::jsonb, NULL, 0, 0),

  -- Milk-Shake
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Milk-Shake',
   'Chocolate, morango ou baunilha — 400ml cremoso',
   17.90, NULL, TRUE, 7,
   (SELECT id FROM categories WHERE name = 'Bebidas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano"]'::jsonb, NULL, 0, 0),

  -- Chá Gelado
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Chá Gelado',
   'Pêssego, limão ou hibisco — garrafa 500ml',
   9.90, NULL, TRUE, 8,
   (SELECT id FROM categories WHERE name = 'Bebidas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegano", "sem_gluten"]'::jsonb, NULL, 0, 0),

  -- Espresso
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Espresso',
   'Café espresso encorpado em xícara dupla',
   7.90, NULL, TRUE, 9,
   (SELECT id FROM categories WHERE name = 'Bebidas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegano", "sem_gluten"]'::jsonb, NULL, 0, 0);

-- ---- 3f. Sobremesas (5 itens) -----------------------------------------------
INSERT INTO products (id, tenant_id, version, created_at, updated_at, name, description, base_price, image_url, is_active, sort_order, category_id, dietary_tags, variation_type, min_variations, max_variations)
VALUES
  -- Tiramisu
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Tiramisu',
   'Clássico italiano com mascarpone, café e cacau — porção individual',
   22.90, NULL, TRUE, 1,
   (SELECT id FROM categories WHERE name = 'Sobremesas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano"]'::jsonb, NULL, 0, 0),

  -- Panna Cotta
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Panna Cotta',
   'Creme cozido italiano com calda de frutas vermelhas',
   19.90, NULL, TRUE, 2,
   (SELECT id FROM categories WHERE name = 'Sobremesas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano", "sem_gluten"]'::jsonb, NULL, 0, 0),

  -- Brownie com Sorvete
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Brownie com Sorvete',
   'Brownie quente de chocolate com bola de sorvete de baunilha',
   21.90, NULL, TRUE, 3,
   (SELECT id FROM categories WHERE name = 'Sobremesas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano"]'::jsonb, NULL, 0, 0),

  -- Canollo Siciliano
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Cannoli Siciliano',
   'Massa crocante recheada com ricota adocicada e gotas de chocolate (2 un)',
   18.90, NULL, TRUE, 4,
   (SELECT id FROM categories WHERE name = 'Sobremesas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano"]'::jsonb, NULL, 0, 0),

  -- Gelato Artesanal
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Gelato Artesanal',
   'Pistachio, baunilha, limone ou chocolate — bola 100g',
   13.90, NULL, TRUE, 5,
   (SELECT id FROM categories WHERE name = 'Sobremesas' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano", "sem_gluten"]'::jsonb, NULL, 0, 0);

-- ---- 3g. Combos (3 combos) --------------------------------------------------
INSERT INTO products (id, tenant_id, version, created_at, updated_at, name, description, base_price, image_url, is_active, sort_order, category_id, dietary_tags, variation_type, min_variations, max_variations)
VALUES
  -- Combo Família
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Combo Família',
   'Pizza Grande Salgada + Pizza Grande Doce + 2 Refrigerantes 2L — economia de 15%',
   149.90, NULL, TRUE, 1,
   (SELECT id FROM categories WHERE name = 'Combos' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '[]'::jsonb, NULL, 0, 0),

  -- Combo Casal
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Combo Casal',
   'Pizza Média Salgada + Entrada à escolha + 2 Sucos Naturais — economia de 10%',
   89.90, NULL, TRUE, 2,
   (SELECT id FROM categories WHERE name = 'Combos' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '[]'::jsonb, NULL, 0, 0),

  -- Combo Festa
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Combo Festa',
   '3 Pizzas Grandes + 2 Refrigerantes 2L + 1 Sobremesa à escolha — economia de 20%',
   219.90, NULL, TRUE, 3,
   (SELECT id FROM categories WHERE name = 'Combos' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '[]'::jsonb, NULL, 0, 0);

-- ---- 3h. Promoções (3 destaque) ---------------------------------------------
INSERT INTO products (id, tenant_id, version, created_at, updated_at, name, description, base_price, image_url, is_active, sort_order, category_id, dietary_tags, variation_type, min_variations, max_variations)
VALUES
  -- Terça do Margherita
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Promoção Terça: Margherita',
   'Pizza Margherita Média toda terça com 20% de desconto',
   35.90, NULL, TRUE, 1,
   (SELECT id FROM categories WHERE name = 'Promoções' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '["vegetariano"]'::jsonb, NULL, 0, 0),

  -- Happy Hour Cerveja
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Happy Hour: Cerveja + Entrada',
   'Cerveja artesanal + entrada à escolha de Sex 17h–19h',
   32.90, NULL, TRUE, 2,
   (SELECT id FROM categories WHERE name = 'Promoções' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '[]'::jsonb, NULL, 0, 0),

  -- Pizza + Sobremesa
  (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
   NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
   'Pizza + Sobremesa Grátis',
   'Qualquer pizza Família e ganhe um Tiramisu ou Panna Cotta',
   89.90, NULL, TRUE, 3,
   (SELECT id FROM categories WHERE name = 'Promoções' AND tenant_id = current_setting('seed.tenant_id')::uuid),
   '[]'::jsonb, NULL, 0, 0);

-- =============================================================================
-- ---- 4. PRODUCT_VARIATIONS (tamanhos para pizzas e bebidas selecionadas) ----
-- =============================================================================
-- Pizzas Salgadas: P/M/G/Família — preço base no produto é o da M; variações sobrescrevem
-- Pizzas Doces: P/M/G — sem Família
-- Bebidas: Lata 350ml / 600ml / 2L para Refrigerante, Suco, Água

-- Helper: insere variações de TAMANHO para todos os produtos de uma dada categoria
-- Pizzas Salgadas — 4 tamanhos
INSERT INTO product_variations (id, tenant_id, version, created_at, updated_at, product_id, name, description, price, sort_order)
SELECT
    gen_random_uuid(),
    current_setting('seed.tenant_id')::uuid,
    0,
    NOW() AT TIME ZONE 'UTC',
    NOW() AT TIME ZONE 'UTC',
    p.id,
    v.sz_name,
    v.sz_desc,
    p.base_price + v.price_delta,
    v.sort_ord
FROM products p
CROSS JOIN (VALUES
    ('Pequena',  'Pizza 25cm – serve 1 pessoa',    -12.00, 1),
    ('Média',    'Pizza 30cm – serve 2 pessoas',     0.00,  2),
    ('Grande',   'Pizza 35cm – serve 3–4 pessoas',  15.00,  3),
    ('Família',  'Pizza 40cm – serve 5–6 pessoas',  28.00,  4)
) AS v(sz_name, sz_desc, price_delta, sort_ord)
WHERE p.tenant_id = current_setting('seed.tenant_id')::uuid
  AND p.category_id = (SELECT id FROM categories WHERE name = 'Pizzas Salgadas' AND tenant_id = current_setting('seed.tenant_id')::uuid);

-- Pizzas Doces — 3 tamanhos (sem Família)
INSERT INTO product_variations (id, tenant_id, version, created_at, updated_at, product_id, name, description, price, sort_order)
SELECT
    gen_random_uuid(),
    current_setting('seed.tenant_id')::uuid,
    0,
    NOW() AT TIME ZONE 'UTC',
    NOW() AT TIME ZONE 'UTC',
    p.id,
    v.sz_name,
    v.sz_desc,
    p.base_price + v.price_delta,
    v.sort_ord
FROM products p
CROSS JOIN (VALUES
    ('Pequena', 'Pizza Doce 25cm – serve 1 pessoa',  -10.00, 1),
    ('Média',   'Pizza Doce 30cm – serve 2 pessoas',   0.00, 2),
    ('Grande',  'Pizza Doce 35cm – serve 3–4 pessoas', 13.00, 3)
) AS v(sz_name, sz_desc, price_delta, sort_ord)
WHERE p.tenant_id = current_setting('seed.tenant_id')::uuid
  AND p.category_id = (SELECT id FROM categories WHERE name = 'Pizzas Doces' AND tenant_id = current_setting('seed.tenant_id')::uuid);

-- Bebidas: Refrigerante — Lata / 600ml / 2L
INSERT INTO product_variations (id, tenant_id, version, created_at, updated_at, product_id, name, description, price, sort_order)
SELECT
    gen_random_uuid(),
    current_setting('seed.tenant_id')::uuid,
    0,
    NOW() AT TIME ZONE 'UTC',
    NOW() AT TIME ZONE 'UTC',
    p.id,
    v.sz_name,
    v.sz_desc,
    v.sz_price,
    v.sort_ord
FROM products p
CROSS JOIN (VALUES
    ('Lata 350ml',   'Lata gelada 350ml',    6.90, 1),
    ('Garrafa 600ml','Garrafa 600ml',        9.90, 2),
    ('Garrafa 2L',   'Garrafa familiar 2L', 16.90, 3)
) AS v(sz_name, sz_desc, sz_price, sort_ord)
WHERE p.tenant_id = current_setting('seed.tenant_id')::uuid
  AND p.name = 'Refrigerante';

-- Bebidas: Suco Natural — 300ml / 500ml
INSERT INTO product_variations (id, tenant_id, version, created_at, updated_at, product_id, name, description, price, sort_order)
SELECT
    gen_random_uuid(),
    current_setting('seed.tenant_id')::uuid,
    0,
    NOW() AT TIME ZONE 'UTC',
    NOW() AT TIME ZONE 'UTC',
    p.id,
    v.sz_name,
    v.sz_desc,
    v.sz_price,
    v.sort_ord
FROM products p
CROSS JOIN (VALUES
    ('300ml', 'Copo 300ml', 9.90,  1),
    ('500ml', 'Copo 500ml', 12.90, 2)
) AS v(sz_name, sz_desc, sz_price, sort_ord)
WHERE p.tenant_id = current_setting('seed.tenant_id')::uuid
  AND p.name = 'Suco Natural';

-- Bebidas: Água Mineral — 500ml / 1,5L
INSERT INTO product_variations (id, tenant_id, version, created_at, updated_at, product_id, name, description, price, sort_order)
SELECT
    gen_random_uuid(),
    current_setting('seed.tenant_id')::uuid,
    0,
    NOW() AT TIME ZONE 'UTC',
    NOW() AT TIME ZONE 'UTC',
    p.id,
    v.sz_name,
    v.sz_desc,
    v.sz_price,
    v.sort_ord
FROM products p
CROSS JOIN (VALUES
    ('500ml', 'Garrafa 500ml', 4.90, 1),
    ('1,5L',  'Garrafa 1,5L',  7.90, 2)
) AS v(sz_name, sz_desc, sz_price, sort_ord)
WHERE p.tenant_id = current_setting('seed.tenant_id')::uuid
  AND p.name = 'Água Mineral';

-- =============================================================================
-- ---- 5. EXTRA_GROUPS + EXTRAS -----------------------------------------------
-- =============================================================================
-- Grupos: Borda Recheada, Adicionais de Pizza, Molhos para Massa, Ponto da Carne

-- ---- 5a. Borda Recheada (max 1 escolha, não obrigatório) --------------------
INSERT INTO extra_groups (id, tenant_id, version, created_at, updated_at, name, min_select, max_select, required)
VALUES (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
        NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
        'Borda Recheada', 0, 1, FALSE);

INSERT INTO extras (id, tenant_id, version, created_at, updated_at, extra_group_id, name, price, display_order)
SELECT gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
       NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
       eg.id, e.name, e.price, e.disp
FROM extra_groups eg
CROSS JOIN (VALUES
    ('Sem borda recheada',       0.00, 1),
    ('Borda de Catupiry',        8.00, 2),
    ('Borda de Cheddar',         8.00, 3),
    ('Borda de Chocolate',       7.00, 4),
    ('Borda de Cream Cheese',    8.50, 5)
) AS e(name, price, disp)
WHERE eg.name = 'Borda Recheada'
  AND eg.tenant_id = current_setting('seed.tenant_id')::uuid;

-- ---- 5b. Adicionais de Pizza (max 4 escolhas, não obrigatório) --------------
INSERT INTO extra_groups (id, tenant_id, version, created_at, updated_at, name, min_select, max_select, required)
VALUES (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
        NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
        'Adicionais de Pizza', 0, 4, FALSE);

INSERT INTO extras (id, tenant_id, version, created_at, updated_at, extra_group_id, name, price, display_order)
SELECT gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
       NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
       eg.id, e.name, e.price, e.disp
FROM extra_groups eg
CROSS JOIN (VALUES
    ('Bacon extra',         5.00, 1),
    ('Catupiry extra',      5.00, 2),
    ('Mussarela extra',     4.00, 3),
    ('Calabresa extra',     4.50, 4),
    ('Ovo',                 3.00, 5),
    ('Palmito',             4.00, 6),
    ('Tomate seco',         3.50, 7),
    ('Azeitona extra',      3.00, 8)
) AS e(name, price, disp)
WHERE eg.name = 'Adicionais de Pizza'
  AND eg.tenant_id = current_setting('seed.tenant_id')::uuid;

-- ---- 5c. Molhos para Massa (exatamente 1 escolha, obrigatório) --------------
INSERT INTO extra_groups (id, tenant_id, version, created_at, updated_at, name, min_select, max_select, required)
VALUES (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
        NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
        'Molhos para Massa', 1, 1, TRUE);

INSERT INTO extras (id, tenant_id, version, created_at, updated_at, extra_group_id, name, price, display_order)
SELECT gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
       NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
       eg.id, e.name, e.price, e.disp
FROM extra_groups eg
CROSS JOIN (VALUES
    ('Molho Sugo (tomate)',        0.00, 1),
    ('Molho Branco (bechamel)',    0.00, 2),
    ('Molho Bolonhesa',           0.00, 3),
    ('Molho Pesto',               2.00, 4),
    ('Molho Quatro Queijos',      3.50, 5),
    ('Molho Carbonara',           2.50, 6)
) AS e(name, price, disp)
WHERE eg.name = 'Molhos para Massa'
  AND eg.tenant_id = current_setting('seed.tenant_id')::uuid;

-- ---- 5d. Caldas para Sobremesa (max 2, não obrigatório) --------------------
INSERT INTO extra_groups (id, tenant_id, version, created_at, updated_at, name, min_select, max_select, required)
VALUES (gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
        NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
        'Caldas e Coberturas', 0, 2, FALSE);

INSERT INTO extras (id, tenant_id, version, created_at, updated_at, extra_group_id, name, price, display_order)
SELECT gen_random_uuid(), current_setting('seed.tenant_id')::uuid, 0,
       NOW() AT TIME ZONE 'UTC', NOW() AT TIME ZONE 'UTC',
       eg.id, e.name, e.price, e.disp
FROM extra_groups eg
CROSS JOIN (VALUES
    ('Calda de Chocolate',       2.00, 1),
    ('Calda de Caramelo',        2.00, 2),
    ('Calda de Frutas Vermelhas',2.50, 3),
    ('Chantilly extra',          2.00, 4),
    ('Granola',                  1.50, 5)
) AS e(name, price, disp)
WHERE eg.name = 'Caldas e Coberturas'
  AND eg.tenant_id = current_setting('seed.tenant_id')::uuid;

-- =============================================================================
-- ---- 6. PRODUCT_EXTRA_GROUPS (vincular grupos a produtos) -------------------
-- =============================================================================
-- RLS em product_extra_groups exige tenant_id = current_setting('app.current_tenant_id')

-- Todas as Pizzas Salgadas → Borda Recheada + Adicionais de Pizza
INSERT INTO product_extra_groups (product_id, extra_group_id, tenant_id)
SELECT p.id, eg.id, current_setting('seed.tenant_id')::uuid
FROM products p
CROSS JOIN extra_groups eg
WHERE p.tenant_id = current_setting('seed.tenant_id')::uuid
  AND p.category_id = (SELECT id FROM categories WHERE name = 'Pizzas Salgadas' AND tenant_id = current_setting('seed.tenant_id')::uuid)
  AND eg.name IN ('Borda Recheada', 'Adicionais de Pizza')
  AND eg.tenant_id = current_setting('seed.tenant_id')::uuid
ON CONFLICT (product_id, extra_group_id) DO NOTHING;

-- Todas as Pizzas Doces → Borda Recheada + Caldas e Coberturas
INSERT INTO product_extra_groups (product_id, extra_group_id, tenant_id)
SELECT p.id, eg.id, current_setting('seed.tenant_id')::uuid
FROM products p
CROSS JOIN extra_groups eg
WHERE p.tenant_id = current_setting('seed.tenant_id')::uuid
  AND p.category_id = (SELECT id FROM categories WHERE name = 'Pizzas Doces' AND tenant_id = current_setting('seed.tenant_id')::uuid)
  AND eg.name IN ('Borda Recheada', 'Caldas e Coberturas')
  AND eg.tenant_id = current_setting('seed.tenant_id')::uuid
ON CONFLICT (product_id, extra_group_id) DO NOTHING;

-- Todas as Massas → Molhos para Massa
INSERT INTO product_extra_groups (product_id, extra_group_id, tenant_id)
SELECT p.id, eg.id, current_setting('seed.tenant_id')::uuid
FROM products p
CROSS JOIN extra_groups eg
WHERE p.tenant_id = current_setting('seed.tenant_id')::uuid
  AND p.category_id = (SELECT id FROM categories WHERE name = 'Massas' AND tenant_id = current_setting('seed.tenant_id')::uuid)
  AND eg.name = 'Molhos para Massa'
  AND eg.tenant_id = current_setting('seed.tenant_id')::uuid
ON CONFLICT (product_id, extra_group_id) DO NOTHING;

-- Sobremesas → Caldas e Coberturas
INSERT INTO product_extra_groups (product_id, extra_group_id, tenant_id)
SELECT p.id, eg.id, current_setting('seed.tenant_id')::uuid
FROM products p
CROSS JOIN extra_groups eg
WHERE p.tenant_id = current_setting('seed.tenant_id')::uuid
  AND p.category_id = (SELECT id FROM categories WHERE name = 'Sobremesas' AND tenant_id = current_setting('seed.tenant_id')::uuid)
  AND eg.name = 'Caldas e Coberturas'
  AND eg.tenant_id = current_setting('seed.tenant_id')::uuid
ON CONFLICT (product_id, extra_group_id) DO NOTHING;

-- =============================================================================
-- ---- 7. CONTAGEM FINAL (conferência) ----------------------------------------
-- =============================================================================
SELECT 'categories'      AS tabela, COUNT(*) AS total FROM categories       WHERE tenant_id = current_setting('seed.tenant_id')::uuid
UNION ALL
SELECT 'products',                  COUNT(*)           FROM products         WHERE tenant_id = current_setting('seed.tenant_id')::uuid
UNION ALL
SELECT 'product_variations',        COUNT(*)           FROM product_variations WHERE tenant_id = current_setting('seed.tenant_id')::uuid
UNION ALL
SELECT 'extra_groups',              COUNT(*)           FROM extra_groups     WHERE tenant_id = current_setting('seed.tenant_id')::uuid
UNION ALL
SELECT 'extras',                    COUNT(*)           FROM extras           WHERE tenant_id = current_setting('seed.tenant_id')::uuid
UNION ALL
SELECT 'product_extra_groups',      COUNT(*)           FROM product_extra_groups WHERE tenant_id = current_setting('seed.tenant_id')::uuid;

\echo '==> 01_demo_catalog.sql concluído com sucesso.'
