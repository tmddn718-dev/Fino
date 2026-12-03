# Figma–React–A2UI mapping

## Canonical naming

The canonical ID is `Domain/Component`. Figma uses the canonical ID. React exports PascalCase. A2UI uses lowercase dotted type names. A fixed UI and an A2UI document must resolve to the same React implementation.

```text
Figma instance ── canonical ID ──> component registry ──> React component
A2UI node type ── allowlisted mapping ────────────────┘
Tokens: FDS Variables ── generated aliases ──> CSS/JS tokens
```

## Mapping table

| Canonical / Figma | React export | A2UI type | Notes |
|---|---|---|---|
| `Core/Button` | `Button` | actions render through host button | execution remains host-owned |
| `Core/IconButton` | `IconButton` | none/direct generation prohibited | host utilities only |
| `Core/TextField` | `TextField` | `input.text` | bounded schema |
| `Core/TextArea` | `TextArea` | none in v1 | conversation composer is host-owned |
| `Core/Select` | `Select` | `input.choice` when options are bounded | renderer may choose radio/select responsively |
| `Core/Checkbox` | `Checkbox` | `input.choice` | explicit consent cannot be prechecked |
| `Core/RadioGroup` | `RadioGroup` | `input.choice` | ≤7 options recommended |
| `Core/Switch` | `Switch` | none in v1 | persistent setting changes are host-owned |
| `Core/Slider` | `Slider` | `input.slider` | paired numeric value |
| `Core/Tabs` | `Tabs` | host composition | not arbitrary nesting |
| `Core/SegmentedControl` | `SegmentedControl` | `input.choice` | ≤4 options |
| `Core/Card` | `Card` | `core.card` | one nesting level |
| `Core/ListRow` | `ListRow` | `core.listRow` | safe route intent only |
| `Core/Badge` | `Badge` | `core.badge` | no critical-only badge |
| `Core/InlineAlert` | `InlineAlert` | `core.inlineAlert` | semantic tone |
| `Core/Toast` | `Toast` | none | host notifications |
| `Core/Dialog` | `Dialog` | none | host overlay |
| `Core/BottomSheet` | `BottomSheet` | none | responsive host overlay |
| `Core/Progress` | `Progress` | `core.progress` | text label required |
| `Core/EmptyState` | `EmptyState` | `core.emptyState` | distinguish permission/no-data |
| `Core/ErrorState` | `ErrorState` | `core.errorState` | safe recovery actions |
| `Finance/MoneyValue` | `MoneyValue` | `finance.moneyValue` | kind/source semantics |
| `Finance/BalanceSummary` | `BalanceSummary` | `finance.balanceSummary` | freshness required |
| `Finance/TransactionRow` | `TransactionRow` | none in v1 | fixed product flow |
| `Finance/BudgetProgress` | `BudgetProgress` | `finance.budgetProgress` | policy provides state |
| `Finance/CashFlowChart` | `CashFlowChart` | `finance.cashFlowChart` | bounded points + table |
| `Finance/CategoryBreakdown` | `CategoryBreakdown` | `finance.categoryBreakdown` | bounded categories |
| `Finance/ComparisonTable` | `ComparisonTable` | `finance.comparison` | no auto-selection |
| `Finance/CalculationDisclosure` | `CalculationDisclosure` | `finance.calculation` | evidence and assumptions |
| `Finance/DataFreshness` | `DataFreshness` | metadata/host decoration | standardized state |
| `Finance/LifeEventCost` | `LifeEventCost` | `finance.lifeEventCost` | existing journey only |
| `Finance/PlanDelta` | `PlanDelta` | `finance.planDelta` | display only |
| `Finance/LegalNotice` | `LegalNotice` | none | product-owned approved copy |
| `Agent/ConversationMessage` | `ConversationMessage` | none | host chat shell |
| `Agent/Composer` | `AgentComposer` | none | host chat shell |
| `Agent/AIAnalysis` | `AIAnalysis` | `agent.analysis` | citations/disclosure |
| `Agent/SourceCitation` | `SourceCitation` | `agent.citation` | redacted provenance |
| `Agent/Plan` | `AgentPlan` | `agent.plan` | outcome steps only |
| `Agent/ApprovalRequest` | `ApprovalRequest` | `agent.approvalPlaceholder` | server-created reference |
| `Agent/TaskStatus` | `TaskStatus` | `agent.taskStatus` | visible state machine |
| `Agent/ToolCallStatus` | `ToolCallStatus` | none/direct | host event translation |
| `Agent/ConnectionStatus` | `ConnectionStatus` | `agent.connectionStatus` | reconnect host intent |
| `Agent/RecoveryPanel` | `RecoveryPanel` | `agent.recovery` | safe scoped actions |
| `Agent/HumanControlBar` | `HumanControlBar` | none | host control only |

## Figma Variables

| Collection | Modes | Examples | Publication |
|---|---|---|---|
| `FDS/Primitive` | none | `color/primary/500`, `space/4`, `radius/card` | library authors only |
| `FDS/Semantic` | Light, Dark | `bg/surface`, `text/primary`, `status/errorFg` | product designers |
| `FDS/Component` | Light, Dark | `button/primaryBg`, `card/padding` | product designers |

Variable names mirror token paths without `$value`. Semantic/component variables alias primitives. Components bind only semantic or component variables. Numeric raw values may be used only in the primitive collection.

## Figma component properties

Standard property axes:

- `Variant`: Filled, Tonal, Outline, Ghost, Flat, AI as relevant.
- `Tone`: Neutral, Primary, AI, Success, Warning, Error, Info.
- `Size`: Small, Medium, Large.
- `State`: Default, Hover, Pressed, Focus, Loading, Disabled, Error as applicable.
- Booleans: `Has leading`, `Has trailing`, `Has description`, `Loading`, `Dismissible`.
- Text: `Label`, `Title`, `Description`, `Helper`.
- Instance swap: `Leading icon`, `Trailing icon`.

Interactive pseudo-states may remain documentation variants rather than product-selected props. React APIs use behavior-derived state; consumers do not manually set `hover` or `focus`.

## React registry

```ts
export const a2uiRegistry = {
  'core.card': Card,
  'core.inlineAlert': InlineAlert,
  'input.text': TextField,
  'input.choice': ChoiceRenderer,
  'input.slider': FinancialSlider,
  'finance.moneyValue': MoneyValue,
  'finance.balanceSummary': BalanceSummary,
  'finance.budgetProgress': BudgetProgress,
  'finance.comparison': ComparisonTable,
  'finance.cashFlowChart': CashFlowChart,
  'finance.categoryBreakdown': CategoryBreakdown,
  'finance.calculation': CalculationDisclosure,
  'finance.lifeEventCost': LifeEventCost,
  'finance.planDelta': PlanDelta,
  'agent.analysis': AIAnalysis,
  'agent.citation': SourceCitation,
  'agent.plan': AgentPlan,
  'agent.taskStatus': TaskStatus,
  'agent.connectionStatus': ConnectionStatus,
  'agent.recovery': RecoveryPanel
} as const;
```

Registry values are illustrative names, not generated source files. Production uses lazy loading only if it preserves validation and does not accept a module path from payload.

## Property mapping example

| Meaning | Figma | React | A2UI |
|---|---|---|---|
| AI surface | `Tone=AI` | `tone="ai"` | `props.tone: "ai"` |
| compact size | `Size=Small` | `size="sm"` | `props.size: "sm"` |
| stale data | `State=Stale` | `state="stale"` | `props.state: "stale"` |
| optional description | `Has description=true` | `description` present | `props.description` present |

## Versioning and CI

- Each component exports a canonical ID and version.
- Schema tests verify every A2UI type resolves to one registry item and prohibited components do not.
- Token tests reject raw hex in component code and unresolved aliases.
- Visual regression covers Light/Dark × compact/expanded × default/error/loading × Korean long copy.
- Accessibility tests cover role/name/state, focus order, contrast, zoom, and chart alternatives.
- Figma changes and React changes use the same change record; automation is helpful but not assumed.

## Ownership

| Domain | Required owners |
|---|---|
| Core | design system + frontend + accessibility |
| Finance | above + product/financial policy |
| Agent/A2UI | above + AI safety/security + backend tool owner |
| Tokens | design system + brand + accessibility |

