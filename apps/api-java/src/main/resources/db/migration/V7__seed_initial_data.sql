-- Seed de dados iniciais para desenvolvimento
-- 1. Criação do usuário Super Admin
-- ID fixo: '00000000-0000-0000-0000-000000000001'
-- E-mail: superadmin@menufacil.com
-- Senha correspondente: super123

INSERT INTO users (
    id, 
    tenant_id, 
    version, 
    created_at, 
    updated_at, 
    name, 
    email, 
    password_hash, 
    system_role, 
    is_active
) 
SELECT 
    '00000000-0000-0000-0000-000000000001',
    NULL,
    0,
    NOW(),
    NOW(),
    'Super Admin',
    'superadmin@menufacil.com',
    '$2b$10$5Vy5juS7zGhCRmsNFNqzTONoKA6.Ie34WAblqiknawOaCsRHcjYX2',
    'super_admin',
    TRUE
WHERE NOT EXISTS (
    SELECT 1 FROM users WHERE email = 'superadmin@menufacil.com'
);

-- 2. Criação dos Planos Padrão do Sistema
-- Plano Básico
INSERT INTO plans (id, tenant_id, version, created_at, updated_at, name, price, max_users, max_products, is_active)
VALUES ('00000000-0000-0000-0000-000000000010', NULL, 0, NOW(), NOW(), 'Básico', 99.00, 3, 50, TRUE)
ON CONFLICT (id) DO NOTHING;

-- Plano Pro
INSERT INTO plans (id, tenant_id, version, created_at, updated_at, name, price, max_users, max_products, is_active)
VALUES ('00000000-0000-0000-0000-000000000020', NULL, 0, NOW(), NOW(), 'Pro', 199.00, 10, 200, TRUE)
ON CONFLICT (id) DO NOTHING;

-- Plano Enterprise
INSERT INTO plans (id, tenant_id, version, created_at, updated_at, name, price, max_users, max_products, is_active)
VALUES ('00000000-0000-0000-0000-000000000030', NULL, 0, NOW(), NOW(), 'Enterprise', 399.00, NULL, NULL, TRUE)
ON CONFLICT (id) DO NOTHING;

-- 3. Associação de Módulos aos Planos Padrão (utilizando os módulos do seed da V4)
-- Limpa associações antigas para evitar duplicidades se a migration rodar novamente
DELETE FROM plan_modules WHERE plan_id IN (
    '00000000-0000-0000-0000-000000000010',
    '00000000-0000-0000-0000-000000000020',
    '00000000-0000-0000-0000-000000000030'
);

-- Módulos do Plano Básico (product, category, order, customer)
INSERT INTO plan_modules (plan_id, module_id)
SELECT '00000000-0000-0000-0000-000000000010', id 
FROM system_modules 
WHERE key IN ('product', 'category', 'order', 'customer');

-- Módulos do Plano Pro (product, category, order, customer, delivery, coupon, kds)
INSERT INTO plan_modules (plan_id, module_id)
SELECT '00000000-0000-0000-0000-000000000020', id 
FROM system_modules 
WHERE key IN ('product', 'category', 'order', 'customer', 'delivery', 'coupon', 'kds');

-- Módulos do Plano Enterprise (todos os módulos disponíveis na system_modules)
INSERT INTO plan_modules (plan_id, module_id)
SELECT '00000000-0000-0000-0000-000000000030', id 
FROM system_modules;
