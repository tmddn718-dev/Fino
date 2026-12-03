# FINO Design System (FDS) v1.0

> Design concept: **Intelligent Soft Clarity**  
> Scope: FINO 생활 금융 AI 에이전트의 모바일·데스크톱·대화형 A2UI  
> Canonical assets: `design-tokens.json` and the eight companion specifications in this package

## 1. Purpose and non-negotiable product constraints

FDS combines financial clarity with an AI agent that remains explainable and user-controlled. It does not redefine FINO’s product scope. Existing PRD priorities, journeys, financial policies, and edge cases remain authoritative.

- P0 foundation remains Gemini, Google Calendar, Supabase Auth/Database/Cron, and A2UI.
- P1 extensions remain ODsay, 참가격, 환율, Firebase Messaging, and a financial-data test API.
- P2 extensions remain Gmail, public-benefit discovery, and Google Tasks.
- Production financial-data access requires applicable agreements, consent, and legal/security review; prototypes use test or synthetic data.
- The representative journeys remain: unexpected life event, living-expense reduction, and purchase decision/support.
- AI may analyze and propose. Any external write, financial-plan mutation, data-sharing scope change, or irreversible action requires explicit user approval.
- No component in this system implies a new FINO feature. Components are presentation and interaction contracts for PRD-defined functionality.

## 2. Evidence and independent FINO decisions

This package separates observed source patterns from new FINO proposals.

| Evidence source | Observed pattern used | Not copied | FINO decision |
|---|---|---|---|
| `toss(3).md` — Brand & Style, Colors, Typography, Spacing, Components, Responsive Behavior | strong information hierarchy; 4 px spacing; role-based tokens; flat surfaces; restrained elevation; large touch targets; Pretendard as an external substitute | Toss blue, proprietary fonts/assets, product copy, product flows, exact component appearance | FINO cobalt identity, dedicated finance/AI separation, responsive two-pane shell where appropriate |
| `bezier(1).md` — semantic color tiers and component catalog | light/dark semantic layers; explicit message, status, form, overlay and feedback states; component variants | Channel Talk branding, exact messenger UI, alpha/beta naming | FINO agent state model, approval gates, tool/API connection states, A2UI safety envelope |
| `banksalad.md` — semantic roles, financial screens, cards/lists, responsive notes | tabular numerals; flat layer/outline cards; financial data grouping; weak-background/strong-text status pattern | green identity, loans/insurance flows and legal copy, inaccessible combinations documented as known gaps | FINO chart palette and financial component grammar with verified contrast |
| Existing FINO PRD context from the referenced project conversation | API priorities, three representative journeys, consent/approval, scheduled work, connection management, 117 prior edge cases plus API failure classes | no new feature or policy | UI states make PRD policies visible and recoverable |

The three source files are references, not upstream dependencies. All FDS names, token mappings, component contracts, and safety rules below are new FINO proposals.

## 3. Design principles

1. **Clarity before density** — expose the current financial state, change, consequence, and next action in that order.
2. **Evidence before confidence** — AI conclusions show source, timestamp, assumptions, and calculation basis.
3. **Proposal before execution** — the agent drafts; the user approves material actions.
4. **One surface, one primary action** — secondary actions remain visibly subordinate.
5. **Finance and AI remain distinguishable** — cobalt denotes product/action; lavender denotes generated analysis; neither color alone communicates status.
6. **Recoverable by default** — API, data, and task failures state what happened, what was preserved, and what the user can do next.
7. **Shared primitives** — fixed UI and A2UI render the same React components with the same tokens and validation.

## 4. Brand and color architecture

### 4.1 Anchors

| Role | Anchor | Use | Restriction |
|---|---:|---|---|
| Primary / FINO Cobalt | `#365DC9` | primary CTA, selected navigation, verified key data | never used as generic chart series or informational status |
| Secondary / AI Lavender | `#756BD0` | AI-generated content marker, reasoning/analysis surface | anchor is 4.40:1 on white; do not use for normal white text. Use `secondary.600` for filled controls |
| Tertiary / Data Sky | `#7496DC` | secondary visualization, comparison series, non-text highlight | 2.94:1 on white; never use for body text or as the sole status cue |

Primary is not “positive,” Secondary is not “uncertain,” and Tertiary is not “information.” Semantic status colors are separate.

### 4.2 Semantic states

| State | Strong text/icon | Soft surface | Meaning |
|---|---:|---:|---|
| Success | `#187A52` | `#E9F7F0` | completed, connected, validated |
| Warning | `#926000` | `#FFF5D6` | review required, stale data, partial result |
| Error | `#BE3434` | `#FDEDED` | failure, invalid, blocked execution |
| Info | `#246BCE` | `#EAF2FF` | neutral operational information |

Text/background combinations are encoded in semantic tokens. Status must also include text and, when useful, an icon.

### 4.3 Light and dark modes

- Light background: `#F6F8FC`; base surface: `#FFFFFF`; primary text: `#17233B`.
- Dark background: `#0C111B`; base surface: `#111622`; primary text: `#F4F7FC`.
- Dark mode is not a literal inversion. Brand anchors remain identity references while interactive and text roles use lighter theme-specific values.
- Charts use separate `chart.*` roles per mode; adjacent series must remain distinguishable in monochrome or with markers/patterns.
- User preference is respected via `prefers-color-scheme`; an in-product override persists when the PRD/settings scope provides one.

## 5. Typography

Font stack: `Pretendard, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`.

| Token | Mobile | Desktop | Weight | Use |
|---|---|---|---:|---|
| display | 32/40 | 40/48 | 700 | rare hero or key outcome |
| heading-xl | 28/36 | 32/40 | 700 | page title, major financial figure |
| heading-lg | 24/32 | 28/36 | 700 | section outcome |
| heading-md | 20/28 | 22/30 | 600 | section title |
| title | 18/26 | 18/26 | 600 | card/title row |
| body-lg | 16/24 | 16/24 | 400 | main copy |
| body | 15/22 | 15/22 | 400 | default UI copy |
| label | 14/20 | 14/20 | 600 | labels and controls |
| caption | 13/18 | 13/18 | 400 | metadata and evidence |

Financial amounts, dates, ratios, and tables use `font-variant-numeric: tabular-nums`. Never rely on font weight alone to distinguish old/new amounts; add labels and explicit signs.

## 6. Layout, shape, elevation, and motion

- Spacing uses 4 px increments: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80.
- Mobile page inset: 20 px; compact devices may use 16 px. Desktop content max: 1200 px; readable narrative/agent column: 720 px.
- Radius: controls 12 px, cards 16 px, sheets/dialogs 20 px, pills 999 px.
- Borders: 1 px semantic hairline. Elevation is reserved for overlays and floating controls; cards are normally flat.
- Motion: 120 ms press, 200 ms state change, 280 ms sheet/dialog. No bounce, decorative parallax, or financial number animation that obscures the final value.
- `prefers-reduced-motion` removes transforms and replaces progress animation with stable text/indicators.

## 7. Information grammar

### Financial facts

Use neutral/primary surfaces, tabular numerals, source and “as of” timestamp. A financial value is either observed, calculated, estimated, or user-entered; the label must say which.

### AI analysis

Use `surface.ai` with an AI label and disclosure control. Separate fact, inference, assumption, and recommendation. Confidence must not be communicated as a fabricated precision percentage unless the underlying model produces a calibrated, product-approved measure.

### Actions

Show before/after, impacted accounts/plans, execution boundary, and cancellation/undo policy before approval. The approval button names the exact action, e.g. “생활비 계획을 62만 원으로 변경”. Avoid generic “확인”.

## 8. Component layers

1. **Core** — Button, IconButton, TextField, Select, Checkbox, Switch, Tabs, Card, ListRow, Badge, InlineAlert, Toast, Dialog, BottomSheet, Progress, Skeleton, EmptyState, ErrorState.
2. **Financial** — MoneyValue, BalanceSummary, TransactionRow, BudgetProgress, CashFlowChart, CategoryBreakdown, ComparisonTable, CalculationDisclosure, DataFreshness, LifeEventCost, LegalNotice.
3. **Agent** — ConversationMessage, AIAnalysis, SourceCitation, AgentPlan, ApprovalRequest, TaskStatus, ToolCallStatus, ConnectionStatus, RecoveryPanel, HumanControlBar.
4. **A2UI catalog** — allowlisted compositions of the same React components. No arbitrary HTML, CSS, JavaScript, navigation, or network calls.

Detailed contracts are in the companion component specifications.

## 9. AI and financial safety model

| Risk tier | Example | UI requirement | Execution rule |
|---|---|---|---|
| R0 — read/present | show balance, explain spending | source + freshness | no approval |
| R1 — simulate | compare budgets, forecast event cost | assumptions + editable inputs | no external write |
| R2 — save/change plan | save budget, schedule a check | before/after + explicit approval | one scoped approval token |
| R3 — external/sensitive | connect API, share data, external write | permissions, recipient/scope, final review | step-up confirmation; never inferred from chat sentiment |

Every execution has `idle → preparing → awaiting_approval → executing → succeeded | failed | partially_succeeded | cancelled`. Retry must be idempotent and show whether prior work was committed. Destructive or legally material operations may not be generated by A2UI unless explicitly allowlisted by product policy.

## 10. Governance

- Canonical token path: `design-tokens.json`; aliases only in components.
- Canonical component IDs match Figma/React/A2UI mapping records.
- Breaking changes require a major version; token aliases are deprecated for at least one minor release.
- Each component ships with light/dark, keyboard, screen-reader, loading, empty, error, disabled, and long-Korean-copy checks as applicable.
- Figma Variables use collections `FDS/Primitive`, `FDS/Semantic`, and `FDS/Component`; modes are Light and Dark.
- Component review requires design, frontend, accessibility, and financial/AI policy owners for regulated or agentic patterns.

## 11. Package index

- `DESIGN.md` — implementation rules for human and AI builders
- `design-tokens.json` — machine-readable tokens
- `CORE_COMPONENTS.md` — shared UI contracts
- `FINANCIAL_COMPONENTS.md` — finance-specific contracts
- `AI_AGENT_COMPONENTS.md` — agent and approval contracts
- `A2UI_CATALOG.md` — allowlisted generated UI schema
- `COMPONENT_MAPPING.md` — Figma/React/A2UI correspondence
- `RESPONSIVE_ACCESSIBILITY.md` — responsive and WCAG guidance

