# Continuação MenuFacil — sweep de endpoints + cleanup de fixes

Sessão anterior fez sweep massivo de endpoints faltantes (Tier 1+2+3),
migrou MinIO→S3/Spaces, implementou rotação de refresh tokens. Suite
unit: 427/427 verde. Restart o backend pra pegar mudanças commitadas.

## Status (`git log --oneline -20`)

Últimos commits (na ordem cronológica):
- `1a2415e` `/auth/refresh` tolera snake_case + cookie
- `2f02dea` Remove fallback X-Customer-Id
- `7fb0f02` ddl-auto: update default
- `50b16ba` AbandonedCartRecoveryWorker
- `3083749` Rotação + blacklist refresh tokens
- `da42878` MinIO → S3 (Spaces) + 8 fixes laterais
- `cfd0ebe` **Sweep massivo de endpoints** (Tier 1+2+3, 4 sistemas novos)
- `d3d2c60` Renomear migrations V7-V10 → V11-V14 (colisão V7 do Gemini)
- `e390c93` `/public/units/{slug}` (vitrine)
- `62ef453` Parse date-only no `/orders/stats/dashboard`
- `3a74438` Admin sem plan recebe todos system_modules como fallback (menu fix)

## ⚠️ Pendências críticas

### 1. Bugs pré-existentes nos ITs (FlywayMigrationIT passa; outros 4 falham)
- **Dollar-quote em PL/pgSQL**: `Unterminated dollar quote started at position 110 in SQL CREATE OR REPLACE FUNCTION create_default_roles_for_tenant(p_tenant_id UUID) RETURNS VOID LANGUAGE plpgsql AS $$ DECLARE v_manager_id UUID`. Algum `JdbcTemplate.execute` ou `statement.execute` está parseando o `$$` errado. Provavelmente em `RoleService` ou seed. Precisa quebrar a string em executes separados ou usar `EXECUTE format(...)` em vez de função inline.

### 2. Endpoints frontend ainda faltantes (Tier 2 restante)
Verificado via grep de `apps/web/src/api/*.ts` vs controllers do api-java:
- `DELETE /customers/me/addresses/{id}` — customer self remover endereço
- `POST /orders/{id}/cancel` — customer cancel
- `PUT /orders/{id}/delivery-person` — admin assign entregador
- `POST /delivery-persons/auto-assign/{orderId}` — auto-assign
- `POST /loyalty/redeem/{rewardId}` — path-param variante (backend tem POST `/redeem` com body)
- `GET /reviews/can-review/{orderId}` — pode avaliar pedido?
- `GET /table-sessions/active/{tableId}`, `/{id}/bill`, `/split-equal`, `/split-consumption`, `/transfer` — operações de mesa (waiter app)
- `GET /tables/{id}/qr`, `PUT /tables/{id}/status` — QR code + status

### 3. Stubs com shape mas dados zerados (Tier 2/3 já adicionados)
Precisam queries agregadas SQL reais quando volume justificar:
- `/orders/stats/dashboard` e `/orders/stats/advanced` — implementados mas usando aggregations em memória (carrega todos os orders do range)
- `/analytics/{customers,delivery,products,segments}` — retornam shape vazio
- `/delivery-persons/scoreboard` — lista entregadores com count=0
- `/reviews/product-ratings` — retorna []
- `/inventory/items/reorder-suggestions` — OK, query simples

### 4. Decisões pendentes do usuário
- Cluster K8s (DOKS) + ArgoCD + secrets (DB/JWT/S3/SES/Evolution)
- Payment gateway — Stripe/MercadoPago/Pagar.me/Iugu?
- Cutover NestJS→Java wave plan
- Container `/certs/` com `digital-certificate.txt` + `private.key` (QzTray)
- Rotacionar keys S3+SES (estão em plaintext no `application.yml`, commit `da42878`)
- Aplicar credenciais reais aos Helm values (`infra/apps/menufacil-api-java/values-*.yaml` têm REPLACE_ME)

## ⚠️ Convenções estabelecidas — NÃO violar

- **Boolean fields**: nunca prefixo `is` (Lombok+MapStruct/Spring Data boolean trap). Sempre `private boolean active`, não `isActive`.
- **Commits**: pt-BR, conventional commit, **sem `Co-Authored-By`** (memória).
- **Mensagens/Swagger/logs em PT-BR**; nomes Java em inglês.
- **Multi-tenancy**: HibernateTenantFilterAspect só ativa filtro quando `TenantContext.getCurrentId() != null` — workers @Scheduled rodam cross-tenant naturalmente.
- **Entity globais** (SystemModule, Permission, Plan, RevokedRefreshToken): `tenant_id` NULL (embora extendam BaseEntity).
- **Migrations**: Vnn__nome.sql. Próxima disponível = **V15** (V7 do Gemini, V8-V10 livres, V11-V14 minhas).
- **DTOs novos com payload do frontend em snake_case**: usar camelCase nos campos Java + `@JsonProperty("snake_case")` + `@JsonAlias("camelCase")`.

## Como continuar

Sugiro nessa ordem:

1. **Restart o backend** (`mvn spring-boot:run` ou via IntelliJ) pra carregar os ~11 commits acima.
2. **Testa o login admin** no `pizza-express` — agora `modules[]` deve vir populado e o sidebar deve renderizar TODOS os grupos (Configurações, Pedidos, etc).
3. **Testa a vitrine pública** (`GET /api/public/units/pizza-express`) — deve retornar 200 com unidades.
4. **Testa `/orders/stats/dashboard?since=2026-06-01&until=2026-06-21`** — não deve mais quebrar com `DateTimeParseException`.

Se algo continuar quebrando, me mande o stack trace do `GlobalExceptionHandler` que eu ataco.

Se tudo OK, próxima frente sugerida: **endpoints faltantes Tier 2 restantes** (lista acima na seção "Pendências críticas #2"). São ~10 endpoints, todos em controllers existentes, padrão claro. ~2h focadas.

## Arquivos-chave de referência

| Conceito | Arquivo |
|---|---|
| Pattern de service novo | `apps/api-java/src/main/java/br/com/menufacil/service/ExtraGroupService.java` |
| Pattern de DTO snake/camel | `apps/api-java/src/main/java/br/com/menufacil/dto/ExtraGroupRequest.java` |
| Pattern de controller com bypass admin | `apps/api-java/src/main/java/br/com/menufacil/controller/LoyaltyController.java` |
| Login flow + modules fallback | `apps/api-java/src/main/java/br/com/menufacil/service/AuthService.java` (linha ~204 modules fallback) |
| Customer JWT extraction | `apps/api-java/src/main/java/br/com/menufacil/config/security/SecurityContextHelper.java` |
| PUBLIC_ROUTES (sem auth) | `apps/api-java/src/main/java/br/com/menufacil/config/security/SecurityConfig.java` |
| Helm values prod | `infra/apps/menufacil-api-java/values-prod.yaml` |

## Memória persistente

- `feedback_lombok_mapstruct_boolean.md` — bug pattern boolean is-prefix
- `feedback_commit_style.md` — pt-BR conventional, sem Co-Authored-By
- `MEMORY.md` — overview do projeto
