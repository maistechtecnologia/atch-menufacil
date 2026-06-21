# Fundação "Verde Fresco" — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar a linguagem visual do `apps/web` para "Verde Fresco" via tokens + fonte + layouts, de modo que todas as telas herdem o novo visual sem reescrita página-a-página.

**Architecture:** Refactor token-first. Os primitivos de `ui/` e as páginas já consomem classes de token do Tailwind v4 (`bg-primary`, `text-foreground`, `bg-accent`, etc.) — zero hex hardcoded em `ui/`. Reescrever os tokens em `src/index.css` propaga o visual. A sidebar admin vira escura via um *scope* de CSS vars (sem reescrever o JSX da nav). Correções pontuais cobrem os poucos pontos laranja-específicos.

**Tech Stack:** React 19, Vite 6, TypeScript, Tailwind CSS v4 (`@theme` + variáveis HSL shadcn), Plus Jakarta Sans (Google Fonts).

## Global Constraints

- Nome do produto permanece **"MenuFácil"** — sem rebrand, sem trocar logo.
- **Não mudar a API/props de nenhum componente** em `src/components/ui/` — só estilo (classes/tokens).
- Primária verde: **`#16A34A`** (hover `#15803D`); acento âmbar **`#F59E0B`** só para destaque/apetite, nunca para status.
- Canvas quase-neutro off-white; flat-by-default (sombra só em hover/flutuante).
- Fonte única: `'Plus Jakarta Sans', system-ui, sans-serif`.
- Storefront tematiza por `var(--tenant-primary)`; nunca hardcodar `#16A34A` em componente de storefront.
- Sem mudanças de lógica, rotas, dados ou API. Light-first (dark mode mantido funcional, não é foco).
- Commits: pt-BR, conventional commit, **sem** trailer `Co-Authored-By`.

---

### Task 1: Tokens globais, fonte e correção do mapeamento `accent`

**Files:**
- Modify: `apps/web/src/index.css` (substituição completa — conteúdo abaixo)
- Modify: `apps/web/index.html` (head: fonte + theme-color)

**Interfaces:**
- Consumes: nada.
- Produces: tokens Tailwind `bg-primary`/`primary-50..900`, `text-foreground`, `bg-card`, `bg-accent` (agora cinza sutil), `bg-muted`, `border-border`, `ring-ring`, `bg-success/warning/danger`, `text-accent-amber`; variáveis de tenant default verde; fonte global Plus Jakarta Sans. A classe `.admin-sidebar` é adicionada na Task 2.

- [ ] **Step 1: Substituir `apps/web/src/index.css` pelo conteúdo completo abaixo**

```css
@import "tailwindcss";

@custom-variant dark (&:where(.dark, .dark *));

@theme {
  --color-primary: #16A34A;
  --color-primary-dark: #15803D;
  --color-primary-light: #22C55E;
  --color-primary-50: #F0FDF4;
  --color-primary-100: #DCFCE7;
  --color-primary-200: #BBF7D0;
  --color-primary-300: #86EFAC;
  --color-primary-400: #4ADE80;
  --color-primary-500: #22C55E;
  --color-primary-600: #16A34A;
  --color-primary-700: #15803D;
  --color-primary-800: #166534;
  --color-primary-900: #14532D;
  --color-secondary: #16201B;
  --color-accent-amber: #F59E0B;
  --color-success: #16A34A;
  --color-warning: #F59E0B;
  --color-danger: #DC2626;

  /* shadcn semantic colors — mapped from CSS variables */
  --color-background: hsl(var(--background));
  --color-foreground: hsl(var(--foreground));
  --color-card: hsl(var(--card));
  --color-card-foreground: hsl(var(--card-foreground));
  --color-popover: hsl(var(--popover));
  --color-popover-foreground: hsl(var(--popover-foreground));
  --color-primary-foreground: hsl(var(--primary-foreground));
  --color-secondary-foreground: hsl(var(--secondary-foreground));
  --color-muted: hsl(var(--muted));
  --color-muted-foreground: hsl(var(--muted-foreground));
  --color-accent: hsl(var(--accent));
  --color-accent-foreground: hsl(var(--accent-foreground));
  --color-destructive: hsl(var(--destructive));
  --color-destructive-foreground: hsl(var(--destructive-foreground));
  --color-border: hsl(var(--border));
  --color-input: hsl(var(--input));
  --color-ring: hsl(var(--ring));
  --color-sidebar-background: hsl(var(--sidebar-background));
  --color-sidebar-foreground: hsl(var(--sidebar-foreground));
  --color-sidebar-border: hsl(var(--sidebar-border));
  --color-chart-1: hsl(var(--chart-1));
  --color-chart-2: hsl(var(--chart-2));
  --color-chart-3: hsl(var(--chart-3));
  --color-chart-4: hsl(var(--chart-4));
  --color-chart-5: hsl(var(--chart-5));

  --radius-lg: 0.75rem;
  --radius-md: calc(var(--radius-lg) - 2px);
  --radius-sm: calc(var(--radius-lg) - 4px);

  --animate-fade-in: fade-in 0.3s ease-out;
  --animate-slide-up: slide-up 0.3s ease-out;
  --animate-scale-in: scale-in 0.2s ease-out;

  @keyframes fade-in {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes slide-up {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes scale-in {
    from { opacity: 0; transform: scale(0.95); }
    to { opacity: 1; transform: scale(1); }
  }
}

:root {
  --background: 150 14% 97%;
  --foreground: 150 18% 11%;
  --card: 0 0% 100%;
  --card-foreground: 150 18% 11%;
  --popover: 0 0% 100%;
  --popover-foreground: 150 18% 11%;
  --primary-hsl: 142 76% 36%;
  --primary-foreground: 0 0% 100%;
  --secondary: 150 14% 96%;
  --secondary-foreground: 150 18% 11%;
  --muted: 150 14% 96%;
  --muted-foreground: 150 6% 44%;
  --accent: 150 14% 94%;
  --accent-foreground: 150 18% 11%;
  --destructive: 0 72% 50%;
  --destructive-foreground: 0 0% 100%;
  --border: 150 10% 90%;
  --input: 150 10% 90%;
  --ring: 142 76% 36%;
  --sidebar-background: 147 27% 8%;
  --sidebar-foreground: 0 0% 100%;
  --sidebar-border: 150 14% 18%;
  --chart-1: 142 76% 36%;
  --chart-2: 38 92% 50%;
  --chart-3: 217 91% 60%;
  --chart-4: 280 65% 60%;
  --chart-5: 340 75% 55%;

  --tenant-primary: #16A34A;
  --tenant-primary-dark: #15803D;
  --tenant-primary-light: #22C55E;
  --tenant-gradient: #16A34A;
}

.dark {
  --background: 150 20% 6%;
  --foreground: 0 0% 98%;
  --card: 150 18% 9%;
  --card-foreground: 0 0% 98%;
  --popover: 150 18% 9%;
  --popover-foreground: 0 0% 98%;
  --primary-hsl: 142 70% 45%;
  --primary-foreground: 0 0% 100%;
  --secondary: 150 14% 15%;
  --secondary-foreground: 0 0% 98%;
  --muted: 150 14% 15%;
  --muted-foreground: 150 8% 64%;
  --accent: 150 14% 16%;
  --accent-foreground: 0 0% 98%;
  --destructive: 0 62% 45%;
  --destructive-foreground: 0 0% 98%;
  --border: 150 12% 18%;
  --input: 150 12% 18%;
  --ring: 142 70% 45%;
  --sidebar-background: 150 24% 5%;
  --sidebar-foreground: 0 0% 98%;
  --sidebar-border: 150 12% 18%;
  --chart-1: 142 70% 45%;
  --chart-2: 38 92% 50%;
  --chart-3: 217 91% 60%;
  --chart-4: 280 65% 60%;
  --chart-5: 340 75% 55%;
  color-scheme: dark;
}

* {
  border-color: hsl(var(--border));
}

body {
  margin: 0;
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  background-color: hsl(var(--background));
  color: hsl(var(--foreground));
}

/* Scrollbar styling */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background: hsl(var(--border));
  border-radius: 3px;
}
::-webkit-scrollbar-thumb:hover {
  background: hsl(var(--muted-foreground));
}

/* Legacy utilities for mobile sidebar */
@keyframes slide-in-left {
  from { transform: translateX(-100%); }
  to { transform: translateX(0); }
}
.animate-slide-in-left {
  animation: slide-in-left 0.2s ease-out;
}

@keyframes slide-in-right {
  from { transform: translateX(100%); opacity: 0; }
  to { transform: translateX(0); opacity: 1; }
}
.animate-slide-in-right {
  animation: slide-in-right 0.3s ease-out;
}

/* Storefront component classes (tenant-themed) */
@layer components {
  .btn-primary {
    background: var(--tenant-gradient);
    @apply text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed;
  }
  .btn-primary:hover {
    filter: brightness(0.9);
  }

  .btn-outline {
    @apply border-2 border-[var(--tenant-primary)] text-[var(--tenant-primary)] hover:bg-[var(--tenant-primary)] hover:text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 active:scale-95;
  }

  .card {
    @apply bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden transition-shadow hover:shadow-md;
  }

  .badge {
    @apply inline-flex items-center justify-center min-w-5 h-5 px-1.5 text-xs font-bold rounded-full;
  }

  .input-field {
    @apply w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[var(--tenant-primary)] focus:ring-2 focus:ring-[var(--tenant-primary)]/20 outline-none transition-all duration-200;
  }
}

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

.skeleton-shimmer {
  background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  border-radius: 0.5rem;
}
```

- [ ] **Step 2: Carregar a fonte e atualizar o theme-color em `apps/web/index.html`**

No `<head>`, logo após a tag `<meta name="viewport" ...>`, adicionar:

```html
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
```

E trocar a linha:

```html
    <meta name="theme-color" content="#FF6B35">
```

por:

```html
    <meta name="theme-color" content="#16A34A">
```

- [ ] **Step 3: Subir o dev server e validar visualmente o login**

Run: `cd apps/web && pnpm dev` (deixar rodando em background)
Navegar até `http://localhost:5173/login` (ajustar porta conforme saída do Vite).
Expected: tela de login renderiza com primária **verde**, fonte Plus Jakarta Sans aplicada, sem erro de console. Comparar com a antiga (laranja) — todo `bg-primary` agora é verde.

- [ ] **Step 4: Commit**

```bash
git add apps/web/src/index.css apps/web/index.html
git commit -m "feat(web): tokens Verde Fresco + Plus Jakarta Sans e fix do mapeamento accent"
```

---

### Task 2: Sidebar admin escura (scope de tokens)

**Files:**
- Modify: `apps/web/src/index.css` (adicionar a classe `.admin-sidebar`)
- Modify: `apps/web/src/components/layout/AdminLayout.tsx` (adicionar a classe nos 2 `<aside>`)

**Interfaces:**
- Consumes: tokens semânticos da Task 1 (`--card`, `--foreground`, `--muted`, `--muted-foreground`, `--accent`, `--accent-foreground`, `--border`).
- Produces: a sidebar admin renderiza escura; o JSX da nav permanece inalterado (item ativo continua `bg-primary text-white`).

- [ ] **Step 1: Adicionar a classe de scope em `apps/web/src/index.css`**

Logo após o bloco `.dark { ... }` (antes da regra `* { border-color: ... }`), inserir:

```css
/* Admin sidebar — dark scope: overrides semantic tokens within the sidebar subtree */
.admin-sidebar {
  --card: 147 27% 8%;
  --foreground: 0 0% 100%;
  --secondary: 150 16% 15%;
  --muted: 150 16% 15%;
  --muted-foreground: 150 8% 64%;
  --accent: 150 18% 16%;
  --accent-foreground: 0 0% 100%;
  --border: 150 12% 18%;
}
```

- [ ] **Step 2: Aplicar `admin-sidebar` no `<aside>` desktop de `AdminLayout.tsx`**

Localizar (≈ linha 492-497):

```tsx
      <aside
        className={cn(
          'hidden lg:flex flex-col bg-card border-r border-border transition-[width] duration-200 h-screen sticky top-0',
```

Trocar a string de classe para incluir `admin-sidebar`:

```tsx
      <aside
        className={cn(
          'admin-sidebar hidden lg:flex flex-col bg-card border-r border-border transition-[width] duration-200 h-screen sticky top-0',
```

- [ ] **Step 3: Aplicar `admin-sidebar` no `<aside>` mobile de `AdminLayout.tsx`**

Localizar (≈ linha 508):

```tsx
          <aside className="absolute left-0 top-0 bottom-0 w-64 bg-card flex flex-col shadow-xl animate-slide-in-left">
```

Trocar para:

```tsx
          <aside className="admin-sidebar absolute left-0 top-0 bottom-0 w-64 bg-card flex flex-col shadow-xl animate-slide-in-left">
```

- [ ] **Step 4: Validar visualmente uma rota admin**

Com o dev server rodando, fazer login e navegar até `/admin`.
Expected: sidebar com fundo verde-escuro (`#0F1A14`), texto da marca/itens em claro, item ativo em verde com texto branco, hover dos itens num cinza-escuro sutil (não dourado), badge de plano âmbar legível, avatar/logout legíveis. Conteúdo principal continua sobre canvas claro. Sem texto ilegível (contraste).

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/index.css apps/web/src/components/layout/AdminLayout.tsx
git commit -m "feat(web): sidebar admin escura via scope de tokens"
```

---

### Task 3: Correções pontuais laranja-específicas (storefront)

**Files:**
- Modify: `apps/web/src/components/layout/CustomerLayout.tsx:150`

**Interfaces:**
- Consumes: token `primary-50` da Task 1.
- Produces: nenhum ponto laranja remanescente nos layouts.

- [ ] **Step 1: Trocar `bg-orange-50` por `bg-primary-50` em `CustomerLayout.tsx`**

Localizar (linha ≈ 150):

```tsx
            <div className="p-2 rounded-xl shrink-0 bg-orange-50">
```

Trocar para:

```tsx
            <div className="p-2 rounded-xl shrink-0 bg-primary-50">
```

- [ ] **Step 2: Confirmar que não restam classes laranja em src**

Run: `cd apps/web && grep -rniE "orange-|#ff6b35|#e55a2b" src`
Expected: nenhuma linha laranja em `src/components/ui` ou `src/components/layout`. Ocorrências remanescentes em páginas de storefront/admin específicas (se houver) ficam para as fases 3–4 e devem ser anotadas, não corrigidas aqui.

- [ ] **Step 3: Validar visualmente uma rota de storefront**

Com o dev server rodando, abrir uma vitrine de tenant (ex.: `/<slug>` conforme rota do app).
Expected: superfícies do cliente em verde (default de `--tenant-primary`), sem resíduo laranja no header/layout.

- [ ] **Step 4: Commit**

```bash
git add apps/web/src/components/layout/CustomerLayout.tsx
git commit -m "fix(web): trocar laranja residual por primary no CustomerLayout"
```

---

### Task 4: Smoke-test visual + build

**Files:**
- Nenhum arquivo modificado (validação).

**Interfaces:**
- Consumes: resultado das Tasks 1–3.
- Produces: confirmação de que a fundação compila e as áreas-chave herdaram o visual sem quebra de layout.

- [ ] **Step 1: Screenshot das 4 áreas-chave**

Com o dev server rodando, capturar (Playwright ou navegador): `/login`, `/` (landing), uma rota `/admin/*`, uma vitrine de storefront.
Expected: cada uma renderiza na linguagem Verde Fresco (verde primário, fonte nova, badges/cards/inputs coerentes), sem layout quebrado e sem erro de console. Não redesenhar nada aqui — apenas confirmar herança.

- [ ] **Step 2: Typecheck + build de produção**

Run: `cd apps/web && pnpm build`
Expected: `tsc -b` sem erros e `vite build` conclui com sucesso (nenhuma mudança quebrou tipos — as APIs dos componentes não mudaram).

- [ ] **Step 3: Commit (se houve algum ajuste de smoke-test)**

Se o smoke-test exigiu correção pontual de quebra de layout, commitar:

```bash
git add -A
git commit -m "fix(web): ajustes de smoke-test da fundação Verde Fresco"
```

Caso contrário, nada a commitar — fundação concluída.

---

## Notas para as próximas fases (fora deste plano)

- **Fase 2 (Público):** redesenhar `LandingPage.tsx` e `admin/Login.tsx` na linguagem Verde Fresco.
- **Fase 3 (Storefront):** Menu → Produto → Checkout → Acompanhamento e demais; varrer hex/orange residual por página.
- **Fase 4 (Admin):** Dashboard + 1 fluxo CRUD modelo → propagar; varrer resíduos por página.
- Atualizar `DESIGN.md`/`PRODUCT.md` e `.impeccable/design.json` para refletir "Verde Fresco" (hoje documentam o laranja "Warm Service Counter").
