# camelCase Keys Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate all JSON payload field keys from snake_case to camelCase on both the Spring backend (removing `@JsonProperty`/`@JsonAlias` snake compat annotations) and the React frontend (renaming field accesses and type declarations), fixing the bug where product creation/update sends snake_case keys that Spring ignores.

**Architecture:** Backend already uses camelCase Java fields; only the Jackson `@JsonProperty("snake_case")` / `@JsonAlias` wrappers need removal. Frontend uses a codemod script to rename all snake_case identifiers in `src/**/*.{ts,tsx}`, guided by a denylist of enum values and localStorage keys that must stay snake_case. After the codemod, TypeScript compilation errors guide manual fixes.

**Tech Stack:** Spring Boot + Jackson (backend), React + TypeScript + Zod + RTK Query (frontend), Node.js ES modules for the codemod script.

## Global Constraints

- Keep snake_case for ENUM VALUE strings: `dine_in`, `out_for_delivery`, `picked_up`, `credit_card`, `debit_card`, `super_admin` — these are string values, not field keys.
- Keep snake_case for localStorage keys starting with `menufacil_`.
- Keep snake_case for DB column `@Column(name=...)` annotations and SQL.
- Keep kebab-case URLs, keep headers (`X-Tenant-Slug`, `X-Unit-Id`).
- Backend verify command: `cd /Users/mesquitadev/Projetos/MaisTech/menufacil/apps/api-java && mvn -q -DskipTests compile` → BUILD SUCCESS.
- Frontend verify command: `cd /Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web && pnpm build` → no errors.
- Branch: `redesign/screens-verde-fresco`. Two commits: backend first, then frontend.
- Commit style: pt-BR conventional, NO Co-Authored-By line.

---

### Task 1: Backend — Remove snake_case Jackson annotations from DTOs

**Files to modify** (14 DTOs under `apps/api-java/src/main/java/br/com/menufacil/dto/`):

| File | Change |
|------|--------|
| `ExtraGroupRequest.java` | Remove `@JsonProperty("min_select")`, `@JsonProperty("max_select")`, `@JsonProperty("is_required")`; keep `@JsonAlias` values that are camelCase aliases (remove them too — field name IS camelCase now) |
| `ExtraGroupResponse.java` | Remove `@JsonProperty("min_select")`, `@JsonProperty("max_select")`, `@JsonProperty("is_required")` |
| `LoyaltyTierRequest.java` | Remove `@JsonProperty("min_points")`, `@JsonProperty("sort_order")` and their `@JsonAlias` |
| `LoyaltyTierResponse.java` | Remove `@JsonProperty("min_points")`, `@JsonProperty("sort_order")` |
| `RefreshTokenRequest.java` | Remove `@JsonAlias("refresh_token")` — field `refreshToken` is already camelCase |
| `RefreshTokenResponse.java` | Remove `@JsonProperty("access_token")`, `@JsonProperty("refresh_token")` |
| `LoginRequest.java` | Remove `@JsonAlias("tenant_slug")` — field `tenantSlug` is already camelCase |
| `AssignDeliveryPersonRequest.java` | Remove `@JsonProperty("delivery_person_id")`, `@JsonAlias({"deliveryPersonId"})` |
| `TransferTableRequest.java` | Remove `@JsonProperty("target_table_id")`, `@JsonAlias({"targetTableId"})` |
| `OpenCashRegisterRequest.java` | Remove `@JsonProperty("opening_balance")`, `@JsonAlias("openingBalance")` |
| `CloseCashRegisterRequest.java` | Remove `@JsonProperty("closing_balance")`, `@JsonAlias("closingBalance")` |
| `SplitConsumptionRequest.java` | Remove `@JsonProperty("person_label")`, `@JsonAlias({"personLabel"})`, `@JsonProperty("order_item_ids")`, `@JsonAlias({"orderItemIds"})` |
| `ProductRecipeRequest.java` | Remove `@JsonProperty("product_id")`, `@JsonAlias("productId")`, `@JsonProperty("inventory_item_id")`, `@JsonAlias("inventoryItemId")`, `@JsonProperty("quantity_per_unit")`, `@JsonAlias("quantityPerUnit")` |
| `ProductRecipeResponse.java` | Remove `@JsonProperty("product_id")`, `@JsonProperty("inventory_item_id")`, `@JsonProperty("quantity_per_unit")` |
| `CashRegisterResponse.java` | Remove `@JsonProperty("opened_by")`, `@JsonProperty("closed_by")`, `@JsonProperty("opened_at")`, `@JsonProperty("closed_at")`, `@JsonProperty("opening_balance")`, `@JsonProperty("closing_balance")`, `@JsonProperty("is_open")` |
| `OrderPerformanceStatsResponse.java` | Remove all `@JsonProperty(...)` on `periodDays`, `totalCompleted`, `avgTotalTime`, `avgWaitTime`, `avgPrepTime`, `avgDeliveryTime`, `fastestOrder`, `slowestOrder`, `rankingFastest`, `rankingSlowest`; remove `@JsonProperty` on inner `OrderRankingItem` fields `orderNumber`, `totalTime`, `createdAt` |

**Interfaces:**
- Consumes: nothing (standalone files)
- Produces: camelCase JSON field names serialized by Jackson from Java camelCase field names

- [ ] **Step 1: Remove snake annotations from ExtraGroupRequest.java**

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/api-java/src/main/java/br/com/menufacil/dto/ExtraGroupRequest.java`.

The final file should look like this (remove the entire Javadoc comment mentioning snake_case frontend compat, remove the 6 `@JsonProperty`/`@JsonAlias` annotations, remove the `import com.fasterxml.jackson.annotation.JsonAlias;` and `import com.fasterxml.jackson.annotation.JsonProperty;` if no other annotations remain):

```java
package br.com.menufacil.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Data
public class ExtraGroupRequest {

    @NotBlank(message = "Nome do grupo e obrigatorio")
    private String name;

    private int minSelect = 0;

    private int maxSelect = 1;

    private boolean required = false;

    @Valid
    private List<ExtraItem> extras = new ArrayList<>();

    @Data
    public static class ExtraItem {
        @NotBlank(message = "Nome do extra e obrigatorio")
        private String name;
        private BigDecimal price = BigDecimal.ZERO;
    }
}
```

- [ ] **Step 2: Remove snake annotations from ExtraGroupResponse.java**

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/api-java/src/main/java/br/com/menufacil/dto/ExtraGroupResponse.java`.

Final file (drop the Javadoc, drop `@JsonProperty` on `minSelect`/`maxSelect`/`required`, remove Jackson imports):

```java
package br.com.menufacil.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
public class ExtraGroupResponse {

    private String id;
    private String name;
    private int minSelect;
    private int maxSelect;
    private boolean required;
    private List<ExtraItem> extras;

    @Data
    @Builder
    public static class ExtraItem {
        private String id;
        private String name;
        private BigDecimal price;
    }
}
```

- [ ] **Step 3: Remove snake annotations from LoyaltyTierRequest.java**

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/api-java/src/main/java/br/com/menufacil/dto/LoyaltyTierRequest.java`.

Final file:

```java
package br.com.menufacil.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Data;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Data
public class LoyaltyTierRequest {

    @NotBlank(message = "Nome do tier e obrigatorio")
    private String name;

    @PositiveOrZero(message = "minPoints nao pode ser negativo")
    private int minPoints = 0;

    private BigDecimal multiplier = BigDecimal.ONE;

    private List<String> benefits = new ArrayList<>();

    private String icon = "medal";

    private String color = "#CD7F32";

    private int sortOrder = 0;
}
```

- [ ] **Step 4: Remove snake annotations from LoyaltyTierResponse.java**

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/api-java/src/main/java/br/com/menufacil/dto/LoyaltyTierResponse.java`.

Final file:

```java
package br.com.menufacil.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
public class LoyaltyTierResponse {

    private String id;
    private String name;
    private int minPoints;
    private BigDecimal multiplier;
    private List<String> benefits;
    private String icon;
    private String color;
    private int sortOrder;
}
```

- [ ] **Step 5: Remove snake alias from RefreshTokenRequest.java**

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/api-java/src/main/java/br/com/menufacil/dto/RefreshTokenRequest.java`.

Final file (drop the long Javadoc paragraph about snake_case compat, drop the `@JsonAlias`, drop the Jackson import):

```java
package br.com.menufacil.dto;

import lombok.Data;

@Data
public class RefreshTokenRequest {

    private String refreshToken;
}
```

- [ ] **Step 6: Remove snake properties from RefreshTokenResponse.java**

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/api-java/src/main/java/br/com/menufacil/dto/RefreshTokenResponse.java`.

Final file (drop the Javadoc, drop `@JsonProperty` on both fields, drop Jackson import):

```java
package br.com.menufacil.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class RefreshTokenResponse {

    private String accessToken;
    private String refreshToken;
}
```

- [ ] **Step 7: Remove snake alias from LoginRequest.java**

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/api-java/src/main/java/br/com/menufacil/dto/LoginRequest.java`.

Final file (drop `@JsonAlias("tenant_slug")` and its Jackson import):

```java
package br.com.menufacil.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class LoginRequest {
    @NotBlank(message = "E-mail é obrigatório")
    @Email(message = "E-mail inválido")
    private String email;

    @NotBlank(message = "Senha é obrigatória")
    private String password;

    private String tenantSlug;
}
```

- [ ] **Step 8: Remove snake annotations from AssignDeliveryPersonRequest.java**

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/api-java/src/main/java/br/com/menufacil/dto/AssignDeliveryPersonRequest.java`.

Final file (drop `@JsonProperty("delivery_person_id")`, `@JsonAlias({"deliveryPersonId"})`, Javadoc line about frontend compat, and Jackson imports):

```java
package br.com.menufacil.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.UUID;

@Data
public class AssignDeliveryPersonRequest {

    @NotNull(message = "deliveryPersonId e obrigatorio")
    private UUID deliveryPersonId;
}
```

- [ ] **Step 9: Remove snake annotations from TransferTableRequest.java**

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/api-java/src/main/java/br/com/menufacil/dto/TransferTableRequest.java`.

Final file:

```java
package br.com.menufacil.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.UUID;

@Data
public class TransferTableRequest {

    @NotNull(message = "ID da mesa de destino e obrigatorio")
    private UUID targetTableId;
}
```

- [ ] **Step 10: Remove snake annotations from OpenCashRegisterRequest.java**

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/api-java/src/main/java/br/com/menufacil/dto/OpenCashRegisterRequest.java`.

Final file:

```java
package br.com.menufacil.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class OpenCashRegisterRequest {

    @NotNull(message = "openingBalance e obrigatorio")
    @PositiveOrZero(message = "openingBalance nao pode ser negativo")
    private BigDecimal openingBalance;
}
```

- [ ] **Step 11: Remove snake annotations from CloseCashRegisterRequest.java**

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/api-java/src/main/java/br/com/menufacil/dto/CloseCashRegisterRequest.java`.

Final file:

```java
package br.com.menufacil.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class CloseCashRegisterRequest {

    @NotNull(message = "closingBalance e obrigatorio")
    @PositiveOrZero(message = "closingBalance nao pode ser negativo")
    private BigDecimal closingBalance;

    private String notes;
}
```

- [ ] **Step 12: Remove snake annotations from SplitConsumptionRequest.java**

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/api-java/src/main/java/br/com/menufacil/dto/SplitConsumptionRequest.java`.

Final file (drop the Javadoc paragraph, drop `@JsonProperty` and `@JsonAlias` on `personLabel` and `orderItemIds`, drop Jackson imports):

```java
package br.com.menufacil.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Data
public class SplitConsumptionRequest {

    @Valid
    @NotEmpty(message = "Pelo menos uma atribuicao e obrigatoria")
    private List<Assignment> assignments = new ArrayList<>();

    @Data
    public static class Assignment {

        @NotNull(message = "Label da pessoa e obrigatorio")
        private String personLabel;

        @NotNull(message = "Lista de itens e obrigatoria")
        private List<UUID> orderItemIds = new ArrayList<>();
    }
}
```

- [ ] **Step 13: Remove snake annotations from ProductRecipeRequest.java**

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/api-java/src/main/java/br/com/menufacil/dto/ProductRecipeRequest.java`.

Final file:

```java
package br.com.menufacil.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

@Data
public class ProductRecipeRequest {

    @NotNull(message = "productId e obrigatorio")
    private UUID productId;

    @NotNull(message = "inventoryItemId e obrigatorio")
    private UUID inventoryItemId;

    @Positive(message = "quantityPerUnit deve ser positivo")
    private BigDecimal quantityPerUnit;
}
```

- [ ] **Step 14: Remove snake annotations from ProductRecipeResponse.java**

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/api-java/src/main/java/br/com/menufacil/dto/ProductRecipeResponse.java`.

Final file:

```java
package br.com.menufacil.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class ProductRecipeResponse {

    private String id;
    private String productId;
    private String inventoryItemId;
    private BigDecimal quantityPerUnit;
}
```

- [ ] **Step 15: Remove snake annotations from CashRegisterResponse.java**

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/api-java/src/main/java/br/com/menufacil/dto/CashRegisterResponse.java`.

Final file:

```java
package br.com.menufacil.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
public class CashRegisterResponse {

    private String id;
    private String openedBy;
    private String closedBy;
    private LocalDateTime openedAt;
    private LocalDateTime closedAt;
    private BigDecimal openingBalance;
    private BigDecimal closingBalance;
    private String notes;
    private boolean open;
}
```

**Note on `is_open`:** The Java field is `open` (boolean, Lombok getter = `isOpen` due to the boolean getter convention, Jackson serializes as `open`). The frontend reads it as `is_open` today — the frontend codemod will update that read to `isOpen` in Task 2. Actually, with Lombok `@Data` and a `boolean open` field, Jackson serializes as `"open"` (not `"isOpen"`). To match what the frontend will expect as `isOpen`, rename the field to `isOpen` (use a non-boolean wrapper type OR use `@JsonProperty("isOpen")` explicitly, OR simply name the field `isOpen` as a `Boolean`).

**Correct approach:** Change `boolean open` to `Boolean isOpen` so Jackson serializes as `"isOpen"`:

```java
package br.com.menufacil.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
public class CashRegisterResponse {

    private String id;
    private String openedBy;
    private String closedBy;
    private LocalDateTime openedAt;
    private LocalDateTime closedAt;
    private BigDecimal openingBalance;
    private BigDecimal closingBalance;
    private String notes;
    private Boolean isOpen;
}
```

Verify that the builder call in the service that builds `CashRegisterResponse` also uses `.isOpen(...)`.

Run:
```bash
grep -rn "\.open(" /Users/mesquitadev/Projetos/MaisTech/menufacil/apps/api-java/src/main/java --include="*.java" | grep -i "cashregister\|CashRegister"
```

If found, update the builder call from `.open(...)` to `.isOpen(...)`.

- [ ] **Step 16: Remove snake annotations from OrderPerformanceStatsResponse.java**

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/api-java/src/main/java/br/com/menufacil/dto/OrderPerformanceStatsResponse.java`.

Final file:

```java
package br.com.menufacil.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class OrderPerformanceStatsResponse {

    private int periodDays;
    private int totalCompleted;
    private int avgTotalTime;
    private int avgWaitTime;
    private int avgPrepTime;
    private int avgDeliveryTime;
    private int fastestOrder;
    private int slowestOrder;
    private List<OrderRankingItem> rankingFastest;
    private List<OrderRankingItem> rankingSlowest;

    @Data
    @Builder
    public static class OrderRankingItem {
        private Integer orderNumber;
        private int totalTime;
        private LocalDateTime createdAt;
    }
}
```

- [ ] **Step 17: Verify backend compiles**

Run:
```bash
cd /Users/mesquitadev/Projetos/MaisTech/menufacil/apps/api-java && mvn -q -DskipTests compile
```

Expected output: `BUILD SUCCESS` (or no output at all with `-q`). If compilation fails, read the error message — it will point to a service or test file that references an old builder field name (e.g., `.open(...)` instead of `.isOpen(...)`) or a missing Jackson import removal that left the code uncompilable. Fix and re-run.

- [ ] **Step 18: Commit backend changes**

```bash
cd /Users/mesquitadev/Projetos/MaisTech/menufacil/apps/api-java
git add src/main/java/br/com/menufacil/dto/ExtraGroupRequest.java
git add src/main/java/br/com/menufacil/dto/ExtraGroupResponse.java
git add src/main/java/br/com/menufacil/dto/LoyaltyTierRequest.java
git add src/main/java/br/com/menufacil/dto/LoyaltyTierResponse.java
git add src/main/java/br/com/menufacil/dto/RefreshTokenRequest.java
git add src/main/java/br/com/menufacil/dto/RefreshTokenResponse.java
git add src/main/java/br/com/menufacil/dto/LoginRequest.java
git add src/main/java/br/com/menufacil/dto/AssignDeliveryPersonRequest.java
git add src/main/java/br/com/menufacil/dto/TransferTableRequest.java
git add src/main/java/br/com/menufacil/dto/OpenCashRegisterRequest.java
git add src/main/java/br/com/menufacil/dto/CloseCashRegisterRequest.java
git add src/main/java/br/com/menufacil/dto/SplitConsumptionRequest.java
git add src/main/java/br/com/menufacil/dto/ProductRecipeRequest.java
git add src/main/java/br/com/menufacil/dto/ProductRecipeResponse.java
git add src/main/java/br/com/menufacil/dto/CashRegisterResponse.java
git add src/main/java/br/com/menufacil/dto/OrderPerformanceStatsResponse.java
git commit -m "refactor(api-java): contrato JSON uniformemente camelCase (remover @JsonProperty/@JsonAlias snake)"
```

---

### Task 2: Frontend — Write and run camelCase codemod script

**Files:**
- Create: `apps/web/scripts/camelize-keys.mjs` (temporary — deleted after running)
- Modify (via codemod): `apps/web/src/**/*.ts` and `apps/web/src/**/*.tsx`
- Manual fix after codemod: `apps/web/src/schemas/admin/productSchema.ts`, `apps/web/src/schemas/admin/categorySchema.ts`, `apps/web/src/schemas/admin/settingsSchema.ts`, `apps/web/src/schemas/admin/customizationSchema.ts`, `apps/web/src/store/slices/tenantSlice.ts`, `apps/web/src/routes/TenantProvider.tsx`, `apps/web/src/api/adminApi.ts`, `apps/web/src/pages/admin/Login.tsx`, `apps/web/src/pages/admin/products/ProductForm.tsx`, `apps/web/src/utils/printService.ts`, `apps/web/src/hooks/useOrderNotifications.ts`

**Interfaces:**
- Consumes: Task 1 (backend now emits camelCase keys)
- Produces: frontend sends camelCase keys, reads camelCase response keys

- [ ] **Step 1: Create the codemod script**

Create `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web/scripts/camelize-keys.mjs`:

```js
#!/usr/bin/env node
// camelize-keys.mjs — one-shot codemod: snake_case field names → camelCase
// Denylist: enum values that must stay snake_case, and menufacil_ localStorage keys.

import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join, extname } from 'path';

const DENYLIST = new Set([
  'dine_in',
  'out_for_delivery',
  'picked_up',
  'credit_card',
  'debit_card',
  'super_admin',
  'new_order', // WebSocket event name — keep as-is
]);

// Also protect any token inside a string that starts with menufacil_
function toCamel(str) {
  return str.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
}

// Replace snake_case word tokens that are NOT in the denylist and NOT
// immediately preceded by 'menufacil_' prefix context.
// Strategy: replace all occurrences of each unique snake_case token found,
// provided it is not in the denylist and not inside a menufacil_ string.
function processContent(content, filePath) {
  // Collect all snake_case tokens in the file
  const snakeRegex = /\b([a-z][a-z0-9]*(_[a-z0-9]+)+)\b/g;
  const tokens = new Set();
  let m;
  while ((m = snakeRegex.exec(content)) !== null) {
    tokens.add(m[1]);
  }

  let result = content;

  for (const token of tokens) {
    if (DENYLIST.has(token)) continue;
    if (token.startsWith('menufacil_')) continue;

    const camel = toCamel(token);
    if (camel === token) continue; // no underscore, skip

    // Replace token as a whole word, but NOT when it appears inside a string
    // that starts with menufacil_ (e.g. 'menufacil_receipt_footer').
    // Approach: split on menufacil_* strings, replace only outside them.
    // Simple approach: do a global word-boundary replace, then revert any
    // accidental replacement inside menufacil_ strings.
    //
    // Because the denylist covers the enum values and we've excluded
    // menufacil_ prefixed tokens from the loop, a plain word-boundary
    // replace is safe for all remaining tokens.

    const wordRe = new RegExp(`\\b${escapeRegex(token)}\\b`, 'g');
    result = result.replace(wordRe, (match, offset) => {
      // Guard: if replacing inside a 'menufacil_...' string value, skip.
      // Look back 20 chars for 'menufacil_'
      const prefix = result.slice(Math.max(0, offset - 15), offset);
      if (prefix.includes('menufacil_')) return match;
      return camel;
    });
  }

  return result;
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function walk(dir) {
  const entries = readdirSync(dir);
  const files = [];
  for (const entry of entries) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      if (entry === 'node_modules' || entry === '.git' || entry === 'dist') continue;
      files.push(...walk(full));
    } else {
      const ext = extname(entry);
      if (ext === '.ts' || ext === '.tsx') files.push(full);
    }
  }
  return files;
}

const srcDir = new URL('../src', import.meta.url).pathname;
const files = walk(srcDir);

let changedCount = 0;
for (const f of files) {
  const original = readFileSync(f, 'utf8');
  const updated = processContent(original, f);
  if (updated !== original) {
    writeFileSync(f, updated, 'utf8');
    console.log(`  updated: ${f.replace(srcDir, 'src')}`);
    changedCount++;
  }
}

console.log(`\nDone. ${changedCount} files updated.`);
```

- [ ] **Step 2: Run the codemod**

```bash
cd /Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web
node scripts/camelize-keys.mjs
```

Expected: prints list of updated files and "Done. N files updated." with N > 0.

- [ ] **Step 3: Delete the codemod script**

```bash
rm /Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web/scripts/camelize-keys.mjs
```

- [ ] **Step 4: First build pass — collect TypeScript errors**

```bash
cd /Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web && pnpm build 2>&1 | head -80
```

Expected: TypeScript errors pointing to fields that the codemod missed (e.g., string literals not caught by the word-boundary regex) or over-replaced (extremely unlikely with the denylist). Read all errors. Typical expected errors:

- `Property 'accessToken' does not exist` → was `access_token` in a destructure from `adminApi.ts` login mutation response type
- `Property 'refreshToken' does not exist` → same
- `Property 'tenantSlug' does not exist` → already camelCase in store, but the API response type in `adminApi.ts` still had `tenant_slug`

- [ ] **Step 5: Fix adminApi.ts — login response type and inline snake params**

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web/src/api/adminApi.ts`.

Line 7: change the login mutation return type from:
```ts
{ user: any; access_token: string; refresh_token: string; modules: string[]; permissions: string[]; plan: any; tenant_slug: string }
```
to:
```ts
{ user: any; accessToken: string; refreshToken: string; modules: string[]; permissions: string[]; plan: any; tenantSlug: string }
```

Line 77: `reorderProducts` body type — the codemod should have changed `sort_order` to `sortOrder`; confirm:
```ts
reorderProducts: builder.mutation<void, { items: { id: string; sortOrder: number }[] }>
```

Line 111: `updateOrderStatus` — `delivery_person_id` in body should be `deliveryPersonId`:
```ts
updateOrderStatus: builder.mutation<void, { id: string; status: string; deliveryPersonId?: string }>
```

Line 119-122: `getDashboardData` — rename `payment_method` and `delivery_person_id` params to `paymentMethod` and `deliveryPersonId`:
```ts
getDashboardData: builder.query<any, { since: string; until: string; status?: string; paymentMethod?: string; deliveryPersonId?: string }>({
  query: ({ since, until, status, paymentMethod, deliveryPersonId }) => ({
    ...
    params: { since, until, ...(status && { status }), ...(paymentMethod && { payment_method: paymentMethod }), ...(deliveryPersonId && { delivery_person_id: deliveryPersonId }) },
```

**IMPORTANT:** URL query param names sent to the backend STAY snake_case if the Spring controller uses `@RequestParam("payment_method")`. Check: these are query string parameters, not JSON body keys. Verify what the backend controller expects. If the Spring `@RequestParam` uses camelCase, send camelCase; if snake, keep snake in the `params` object values. Check with:
```bash
grep -rn "payment_method\|delivery_person_id" /Users/mesquitadev/Projetos/MaisTech/menufacil/apps/api-java/src/main/java --include="*.java" | grep "@RequestParam" | head -10
```

Line 283: `assignDeliveryPerson` body — `delivery_person_id` → `deliveryPersonId`:
```ts
assignDeliveryPerson: builder.mutation<void, { orderId: string; deliveryPersonId: string | null }>
```

Line 299: `openCashRegister` body — `opening_balance` → `openingBalance`:
```ts
openCashRegister: builder.mutation<any, { openingBalance: number }>
```

Line 303: `closeCashRegister` body — `closing_balance` → `closingBalance`:
```ts
closeCashRegister: builder.mutation<any, { closingBalance: number; notes?: string }>
```

- [ ] **Step 6: Fix Login.tsx destructure**

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web/src/pages/admin/Login.tsx`.

Line 39: change:
```ts
const { user, tenant_slug, modules, plan, permissions, access_token } = result;
```
to:
```ts
const { user, tenantSlug, modules, plan, permissions, accessToken } = result;
```

Line 44: change `tenantSlug: tenant_slug,` to `tenantSlug: tenantSlug,` (or just `tenantSlug,`).
Line 48: change `accessToken: access_token,` to `accessToken: accessToken,` (or just `accessToken,`).

Also check `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web/src/routes/AdminProtectedRoute.tsx`:
- Line 22: `data.access_token` → `data.accessToken`
- Line 28: `data.tenant_slug` → `data.tenantSlug`

- [ ] **Step 7: Fix tenantSlice.ts — Tenant interface field names**

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web/src/store/slices/tenantSlice.ts`.

The `Tenant` interface has fields that map to what the backend sends (via `TenantPublicResponse`) PLUS locally computed fields. The backend sends (all already camelCase in `TenantPublicResponse`): `logoUrl`, `bannerUrl`, `primaryColor`, `secondaryColor`, `accentColor`, `minOrderValue`, `orderModes`, `businessHours`.

The locally computed fields (`is_open`, `next_open_label`, `delivery_fee`, etc.) must also migrate to camelCase in the interface, since TenantProvider sets them onto the tenant state object.

Change the `Tenant` interface from having snake_case fields to:

```ts
export interface Tenant {
  id: string;
  slug: string;
  name: string;
  logoUrl: string | null;
  bannerUrl: string | null;
  primaryColor: string;
  secondaryColor: string | null;
  accentColor: string | null;
  description: string | null;
  address: string | null;
  phone: string | null;
  openingHours: string | null;
  isOpen: boolean;
  nextOpenLabel: string | null;
  hoursLabel: string | null;
  deliveryFee: number;
  minOrderValue: number;
  estimatedDeliveryTime: string | null;
  businessHours?: Record<string, { open: boolean; openTime: string; closeTime: string }> | null;
  orderModes?: {
    delivery: boolean;
    pickup: boolean;
    dine_in: boolean;   // ← VALUE "dine_in" stays, but the KEY "dine_in" inside this object IS a key; rename to dinein or keep? This is an object key derived from a DB enum value. Keep the DB enum shape as-is since the backend sends this parsed JSON as-is. Check TenantPublicResponse.orderModes — it's a String column. The frontend parses it. Keep object keys as the backend JSON uses them (which mirrors the DB enum values). So keep `dine_in` as the object key here since it's a parsed JSON string from backend.
  } | null;
  plan?: {
    name: string;
    modules?: Array<{ key: string; name: string }>;
  } | null;
}
```

**Note on `orderModes.dine_in`:** This is parsed from a JSON string the backend stores and returns. The key comes from the DB enum value `dine_in`. Do NOT rename it — it is a value-derived key. Keep `dine_in` as the key in `orderModes`.

The codemod will have already touched these. Verify the file is correct after codemod and fix any over-replacements.

- [ ] **Step 8: Fix TenantProvider.tsx — update computeStoreStatus return type and dispatch call**

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web/src/routes/TenantProvider.tsx`.

The `computeStoreStatus` function currently returns `{ is_open, next_open_label, hours_label }`. After the codemod it should return `{ isOpen, nextOpenLabel, hoursLabel }`. Check the function body and all return statements:

```ts
function computeStoreStatus(...): { isOpen: boolean; nextOpenLabel: string | null; hoursLabel: string | null } {
  // ...
  return { isOpen: true, nextOpenLabel: null, hoursLabel: null };
  // ... etc
}
```

And the dispatch calls:
```ts
const { isOpen, nextOpenLabel, hoursLabel } = computeStoreStatus(data.businessHours);
dispatch(setTenant({ ...data, isOpen, nextOpenLabel, hoursLabel }));
```

The codemod should handle most of this. Verify the file looks correct by reading it after Step 2.

- [ ] **Step 9: Fix productSchema.ts and other schemas**

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web/src/schemas/admin/productSchema.ts`.

After codemod, all field names should be camelCase. Verify the schema looks like:

```ts
export const productSchema = z.object({
  name: z.string().min(1, 'Nome obrigatório'),
  description: z.string().optional().default(''),
  basePrice: z.coerce.number().min(0, 'Preço inválido'),
  categoryId: z.string().min(1, 'Categoria obrigatória'),
  imageUrl: z.string().nullable().optional().default(null),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).default(0),
  minVariations: z.coerce.number().int().min(0).default(0),
  maxVariations: z.coerce.number().int().min(0).default(0),
  dietaryTags: z.array(z.string()).default([]),
  variations: z.array(variationSchema).default([]),
  extraGroupIds: z.array(z.string()).default([]),
});

export type ProductFormData = z.infer<typeof productSchema>;
```

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web/src/schemas/admin/categorySchema.ts`: `sort_order` → `sortOrder`.

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web/src/schemas/admin/settingsSchema.ts`: `min_order_value` → `minOrderValue`.

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web/src/schemas/admin/customizationSchema.ts`: `primary_color` → `primaryColor`, `secondary_color` → `secondaryColor`, `accent_color` → `accentColor`, `logo_url` → `logoUrl`, `banner_url` → `bannerUrl`.

The codemod should have done these. Read each file and confirm.

- [ ] **Step 10: Fix ProductForm.tsx — verify all camelCase after codemod**

Read `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web/src/pages/admin/products/ProductForm.tsx`.

Confirm the `defaultValues` block uses:
```ts
defaultValues: {
  name: '',
  description: '',
  basePrice: 0,
  categoryId: '',
  imageUrl: null,
  isActive: true,
  sortOrder: 0,
  minVariations: 0,
  maxVariations: 0,
  dietaryTags: [],
  variations: [],
  extraGroupIds: [],
},
```

Confirm the `reset(product)` block uses `product.basePrice`, `product.categoryId`, `product.imageUrl`, `product.isActive`, `product.sortOrder`, `product.minVariations`, `product.maxVariations`, `product.dietaryTags`, `product.extraGroupIds`.

Confirm `watch('extraGroupIds')` and `watch('dietaryTags')` use camelCase names.

Confirm `setValue('dietaryTags', ...)`, `setValue('extraGroupIds', ...)` use camelCase.

Confirm `<FormField control={control} name="categoryId" ...>`, `<FormField control={control} name="basePrice" ...>`, `<FormField control={control} name="isActive" ...>`, `<FormField control={control} name="sortOrder" ...>`, `<FormField control={control} name="imageUrl" ...>`, `<FormField control={control} name="minVariations" ...>`, `<FormField control={control} name="maxVariations" ...>`.

- [ ] **Step 11: Fix printService.ts — update PrintOrder interface and usages**

Edit `/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web/src/utils/printService.ts`.

The codemod should have changed the interface fields. After codemod verify:
- `productName` (was `product_name`)
- `variationName` (was `variation_name`)
- `unitPrice` (was `unit_price`)
- `extraName` (was `extra_name`) — but wait, `extra_name` → `extraName` — however, the DENYLIST only excludes 6 specific tokens. `extra_name` is not in the denylist, so codemod will change it.
- `extraPrice` (was `extra_price`)
- `orderNumber` (was `order_number`)
- `orderType` (was `order_type`)
- `createdAt` (was `created_at`)
- `deliveryFee` (was `delivery_fee`)
- `paymentMethod` (was `payment_method`)
- `changeFor` (was `change_for`)
- `addressSnapshot` (was `address_snapshot`)

Also the switch/case strings `'order_number'` and `'order_type'` are string literal IDs (not field keys) used as `id` values in a configuration array — these are internal IDs, not JSON keys. They should stay as-is (they're not JSON payload keys). The codemod uses word-boundary regex on the raw text, so it WILL change them. After running, check lines 102-103 and ensure the `id` values still match the `case` statements. If the codemod changed `'order_number'` to `'orderNumber'` in the config array AND in the case labels, that's consistent and fine.

- [ ] **Step 12: Fix storefront pages — tenant field accesses**

The codemod will rename tenant field accesses. Verify key files read the right camelCase names:

`/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web/src/pages/storefront/StoreFront.tsx`:
- `tenant.isOpen` (was `tenant.is_open`)
- `tenant.nextOpenLabel` (was `tenant.next_open_label`)
- `tenant.bannerUrl` (was `tenant.banner_url`)
- `tenant.logoUrl` (was `tenant.logo_url`)
- `tenant.estimatedDeliveryTime` (was `tenant.estimated_delivery_time`)
- `tenant.deliveryFee` (was `tenant.delivery_fee`)

`/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web/src/pages/storefront/Menu.tsx`, `Checkout.tsx`, `ProductDetail.tsx`, `Account.tsx`:
- `tenant.isOpen`, `tenant.nextOpenLabel`, `group.isRequired`, `group.minSelect`, `group.maxSelect`, `order.orderNumber`, `order.orderType`, `order.createdAt`, `order.deliveryFee`, `order.paymentMethod`
- `tier.minPoints` (was `tier.min_points` in Account.tsx)

`/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web/src/components/layout/CustomerLayout.tsx`:
- `tenant.isOpen`, `tenant.logoUrl`

`/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web/src/components/cart/CartDrawer.tsx`:
- `tenant.isOpen`, `tenant.nextOpenLabel`, `tenant.deliveryFee`, `item.productId`, `item.variationId`

`/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web/src/hooks/useTenantBranding.ts`:
- `tenant.primaryColor`, `tenant.secondaryColor`, `tenant.accentColor`

`/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web/src/hooks/useOrderNotifications.ts`:
- `order.orderNumber` consistently (remove the `order.order_number ?? order.orderNumber` fallbacks — just use `order.orderNumber`)

`/Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web/src/hooks/useAbandonedCartSync.ts`:
- `item.productId` (was `item.product_id`)

- [ ] **Step 13: Second build pass — fix remaining TypeScript errors**

```bash
cd /Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web && pnpm build 2>&1 | grep "error TS" | head -40
```

Read each error and fix. Common patterns:
- Missing camelCase field on an object type `any` → TypeScript won't catch (it's `any`), fine.
- A zod schema field name no longer matches a `FormField name=""` prop → update the `name` prop string.
- A store slice action payload type mismatch → update the type.
- An interface field used somewhere the codemod missed → update usage.

Repeat until `pnpm build` exits with no errors.

- [ ] **Step 14: Verify the specific product payload is camelCase**

Run a grep to confirm no snake_case remains in ProductForm:
```bash
grep -n "[a-z]_[a-z]" /Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web/src/pages/admin/products/ProductForm.tsx
```

Expected: no output (or only false positives like Tailwind classes, which are excluded by context).

Run the full residual check from the brief:
```bash
grep -rnE "[a-z]+_[a-z]" /Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web/src --include="*.ts" --include="*.tsx" | grep -vE "menufacil_|dine_in|out_for_delivery|picked_up|credit_card|debit_card|super_admin" | grep -vE "className|text-|bg-|hover:|focus:|ring-|border-|from-|to-|font-|py-|px-|gap-|ml-|mr-|mt-|mb-|min-|max-|flex-|grid-|animate-|cursor-|rounded|shadow|active:|sm:|lg:|md:|//" | head -30
```

Review each remaining hit. Expected legitimate remainders:
- `new_order` event string in `notificationSounds.ts` — this is a WebSocket event name; keep.
- Any Tailwind or CSS class string not caught by the filter.
- Any dynamic string literal from the backend that isn't a field key.

Document and address any true payload field that slipped through.

- [ ] **Step 15: Commit frontend changes**

```bash
cd /Users/mesquitadev/Projetos/MaisTech/menufacil/apps/web
git add src/
git commit -m "refactor(web): migrar chaves de payload para camelCase (alinhar com Spring)"
```

---

### Task 3: Write report

**Files:**
- Create: `/Users/mesquitadev/Projetos/MaisTech/menufacil/.superpowers/sdd/camelcase-keys-report.md`

- [ ] **Step 1: Gather commit SHAs**

```bash
cd /Users/mesquitadev/Projetos/MaisTech/menufacil && git log --oneline -5
```

- [ ] **Step 2: Count changed frontend files**

```bash
cd /Users/mesquitadev/Projetos/MaisTech/menufacil && git diff HEAD~1 --name-only | grep "apps/web/src" | wc -l
```

- [ ] **Step 3: Write the report**

Create `/Users/mesquitadev/Projetos/MaisTech/menufacil/.superpowers/sdd/camelcase-keys-report.md` with ≤14 lines:

```markdown
# camelCase Migration Report

**Status:** DONE
**Backend commit:** <SHA> refactor(api-java): contrato JSON uniformemente camelCase (remover @JsonProperty/@JsonAlias snake)
**Frontend commit:** <SHA> refactor(web): migrar chaves de payload para camelCase (alinhar com Spring)
**mvn compile:** BUILD SUCCESS
**pnpm build:** exit 0, no errors
**Frontend files changed:** N files in src/
**Product payload camelCase confirmed:** basePrice ✓ categoryId ✓ imageUrl ✓ isActive ✓ sortOrder ✓ minVariations ✓ maxVariations ✓ dietaryTags ✓ variations:[{name,description,price}] ✓ extraGroupIds ✓
**Residual concerns:** <any remaining snake tokens and their justification, or "none">
```
