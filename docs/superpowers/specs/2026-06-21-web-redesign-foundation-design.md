# Redesign da Interface do `web` — Fase 1: Fundação ("Verde Fresco")

**Data:** 2026-06-21
**App alvo:** `apps/web` (admin + storefront + landing + login)
**Status:** Aprovado para planejamento

---

## 1. Contexto e objetivo

O `apps/web` é o app unificado do MenuFácil (painel admin do restaurante + vitrine do cliente + landing + login), com 70+ telas e ~28 primitivos de UI. O usuário pediu para **recriar a interface do zero**, com uma **nova linguagem visual**. O nome do produto **permanece "MenuFácil"** (sem rebrand).

Direção visual escolhida e validada (via companion visual): **"Verde Fresco"** — verde esmeralda como primária, sensação de comida fresca, confiável e moderna; neutros quase-neutros, cantos suaves, tom amigável e hospitaleiro.

## 2. Decomposição (roadmap)

Recriar 70+ telas de uma vez não é um único spec viável. O trabalho é fatiado em fases, **cada uma com seu próprio ciclo spec → plano → implementação**:

| Fase | Conteúdo | Ciclo |
|---|---|---|
| **1. Fundação** | Tokens, primitivos de UI, layouts | **Este spec** |
| 2. Público | Landing (`/`) + Login | Spec próprio |
| 3. Storefront | Menu → Produto → Checkout → Acompanhamento → demais | Spec próprio |
| 4. Admin | Dashboard + 1 fluxo CRUD modelo → propaga ao resto | Spec próprio |

A Fase 1 é a alavanca: ao reescrever **tokens + primitivos + layouts**, todas as telas herdam a nova linguagem automaticamente, sem reescrever página por página. As fases seguintes lapidam superfícies específicas sobre essa base.

## 3. Escopo desta fase (Fundação)

**Dentro do escopo:**
1. **Design tokens** em `src/index.css` (cores, tipografia, raio, espaçamento, sombra, motion).
2. **Primitivos de UI** em `src/components/ui/` — atualizar a aparência (não a API pública) de todos os componentes para a nova linguagem.
3. **Layouts** — `AdminLayout` (sidebar escura + header) e `CustomerLayout`.
4. **Tipografia** — adicionar a fonte **Plus Jakarta Sans** e aplicá-la globalmente.
5. **Tema multi-tenant** — `--tenant-primary` default passa de laranja para verde.

**Fora do escopo (fases posteriores):**
- Redesenho página a página (Landing, Login, telas de storefront e admin).
- Mudanças de comportamento/lógica, rotas, dados ou API.
- Refino de dark mode (estrutura de variáveis é mantida; foco é light-first).
- Troca de nome/logo do produto.

**Princípio de não-quebra:** as APIs/props dos componentes em `ui/` **não mudam**. Apenas estilo (classes/tokens). Assim nenhuma página existente quebra ao herdar o novo visual.

## 4. Linguagem visual — "Verde Fresco"

**North Star:** *A Feira Fresca* — comida fresca servida com cuidado. Confiável para o operador (denso, rápido, sem dúvida no clique durante o rush) e convidativo para o cliente (apetitoso, claro). Verde carrega frescor e confiança; o âmbar carrega apetite, usado com parcimônia.

**Personalidade:** amigável + eficiente (hospitaleiro, confiável, afiado). Mantém os anti-references já definidos: não-POS-legado, não-template-SaaS-genérico, não-fofo-demais, não-corporativo-frio.

## 5. Design tokens (valores exatos)

### Cores — Marca (verde)
| Token | Hex |
|---|---|
| primary-50 | `#F0FDF4` |
| primary-100 | `#DCFCE7` |
| primary-200 | `#BBF7D0` |
| primary-300 | `#86EFAC` |
| primary-400 | `#4ADE80` |
| primary-500 | `#22C55E` |
| **primary (600)** | **`#16A34A`** |
| primary-700 (hover) | `#15803D` |
| primary-800 | `#166534` |
| primary-900 | `#14532D` |

### Cores — Neutros e superfícies
| Token | Hex | Uso |
|---|---|---|
| background (canvas) | `#F7F8F6` | fundo do app (quase-neutro, baixíssima croma) |
| card / surface | `#FFFFFF` | cards, painéis |
| foreground (ink) | `#16201B` | títulos/texto principal |
| muted-foreground | `#6B7570` | texto secundário |
| border | `#E6E9E5` | hairline de cards/divisórias |
| input-bg | `#FAFBFA` | fundo de campos |

### Cores — Semântica e acento
| Token | Hex |
|---|---|
| success | `#16A34A` (reusa a marca) |
| warning | `#F59E0B` |
| danger | `#DC2626` |
| info | `#2563EB` |
| **accent (âmbar/apetite)** | `#F59E0B` |

Badges usam fundo tonal + texto saturado: sucesso `#DCFCE7`/`#15803D`, aviso `#FEF3C7`/`#92560A`, erro `#FEE2E2`/`#B91C1C`, info `#DBEAFE`/`#1D4ED8`.

### Tipografia — Plus Jakarta Sans
Fonte única: `'Plus Jakarta Sans', system-ui, -apple-system, sans-serif`. Escala rem fixa (sem clamp — UI de produto em DPI consistente):

| Papel | Tamanho | Peso | Tracking |
|---|---|---|---|
| display | 2.125rem (34px) | 800 | -0.025em |
| h1 | 1.75rem (28px) | 700 | -0.02em |
| h2 | 1.375rem (22px) | 700 | -0.02em |
| title | 1rem (16px) | 700 | -0.01em |
| body | 0.875rem (14px) | 400 | normal |
| label | 0.6875–0.75rem (11–12px) | 700 | 0.06em, uppercase |

### Raio
| Elemento | Raio |
|---|---|
| card | `1rem` (16px) |
| botão / input | `0.75rem` (12px) |
| badge / pill | `999px` |

### Sombra (flat-by-default)
- `resting`: `0 1px 2px 0 rgb(0 0 0 / 0.05)` — cards em repouso (com hairline).
- `lift`: `0 4px 6px -1px rgb(0 0 0 / 0.1)` — card interativo em hover.
- Sombra mais pesada só em elementos flutuantes (modal, dropdown).

### Motion
- Easing padrão: `cubic-bezier(0.4, 0, 0.2, 1)`, 200ms.
- Press: `active:scale-[0.98]` em botões.
- Foco: `box-shadow 0 0 0 3px rgba(22,163,74,.15)` + `border-color primary`.

## 6. Primitivos de UI a atualizar

Todos em `src/components/ui/`. Manter API; trocar só estilo para os tokens acima.

- **Núcleo:** `Button`, `Input`, `Textarea`, `Select`, `Toggle`, `Label`, `PasswordInput`, `PriceInput`, `SearchInput`, `SmartSearch`.
- **Superfícies:** `Card`, `FormCard`, `Modal`, `AlertDialog`, `ConfirmDialog`, `Separator`.
- **Feedback/estado:** `Badge`, `Spinner`, `Skeleton`, `EmptyState`, `ErrorAlert`, `ToastContainer`, `NotificationPanel`.
- **Dados/navegação:** `Table`, `Tabs`, `PageHeader`.
- **Mídia:** `ImageUpload`.

Cada componente interativo deve cobrir todos os estados: default, hover, focus-visible, active, disabled, loading, error.

**Nota técnica:** o projeto mistura dois padrões — alguns componentes usam `cva` (ex.: `Button`, `Badge`) e a regra Figma documenta "objetos simples". Manter o padrão **já existente em cada arquivo**; não refatorar a abordagem nesta fase (apenas valores/classes).

## 7. Layouts

- **`AdminLayout`:** sidebar escura (`#0F1A14`, verde-quase-preto) com item ativo em verde primário; header claro; conteúdo sobre canvas `#F7F8F6`. Mantém padrões responsivos atuais (desktop `w-64`/`w-[72px]` colapsada; mobile overlay).
- **`CustomerLayout`:** superfícies claras, temáticas por `var(--tenant-primary)`.

## 8. Tema multi-tenant

- Superfícies do cliente continuam tematizadas por `var(--tenant-primary)`.
- O **default** de `--tenant-primary` (e `--tenant-primary-dark`/`-light`) passa de laranja para a família verde (`#16A34A` / `#15803D` / `#22C55E`).
- Admin/landing/login usam classes `primary` (verde) diretamente, não as variáveis de tenant.
- **Regra:** não hardcodar `#16A34A` em componentes de storefront — usar a variável de tenant.

## 9. Abordagem de migração (token-first)

1. Definir tokens novos em `index.css` (`@theme` + variáveis HSL `:root`/`.dark` + variáveis de tenant) e carregar a fonte.
2. Atualizar os primitivos de `ui/` para os tokens (sem mudar API).
3. Atualizar os 2 layouts.
4. Smoke-test visual de uma amostra de telas de cada área (1 admin, 1 storefront, login, landing) para confirmar que herdaram o visual sem quebrar layout — **sem redesenhá-las** (isso é fase posterior).

Como as páginas consomem tokens/primitivos, a maior parte do visual novo aparece sem editar páginas. Ajustes pontuais de página ficam para as Fases 2–4.

## 10. Critérios de sucesso

- `index.css` expõe a paleta Verde Fresco, a fonte Plus Jakarta Sans e os tokens de raio/sombra/motion.
- Todos os primitivos em `ui/` renderizam na nova linguagem, com a API preservada (nenhuma página precisa mudar imports/props).
- `AdminLayout` e `CustomerLayout` refletem o novo visual.
- Default de `--tenant-primary` é verde.
- App compila (`build`/`typecheck`) e as telas de amostra renderizam sem quebra de layout.

## 11. Riscos e mitigações

- **Cores hardcoded em páginas** (ex.: `bg-primary` antigo, hex soltos): o token-first cobre as que usam classes de token; hex soltos aparecem no smoke-test e entram como ajuste pontual ou ficam para a fase da respectiva tela.
- **`primary-foreground` em sidebars/botões:** garantir contraste do texto sobre verde (`#fff`).
- **Dark mode:** manter variáveis para não quebrar `.dark`, mas não é foco; possíveis imperfeições aceitas nesta fase.
- **Acento âmbar próximo de "warning":** usar âmbar como acento só em contextos de destaque/apetite, não em status — para não confundir com aviso.
