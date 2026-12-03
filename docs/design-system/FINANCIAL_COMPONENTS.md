# FINO financial component specification

Financial components adopt tabular numerals and flat/outlined grouping patterns observed in `banksalad.md`, plus the hierarchy and restrained surfaces observed in `toss(3).md`. Exact visuals, product flows, colors, and copy are not reused. The contracts below are new FINO proposals constrained by the existing FINO PRD.

## Financial truth model

Each value declares its epistemic status:

- **Observed** — received from a connected source; show source and freshness.
- **Calculated** — deterministically computed; disclose formula and inputs.
- **Estimated** — forecast or incomplete data; label as estimate and show assumptions/range where available.
- **User-entered** — user-provided; show edit affordance when allowed.
- **AI-derived** — inference/recommendation; render through Agent components, never as an observed balance.

## Inventory

| Canonical ID | React | Purpose | Key variants | A2UI |
|---|---|---|---|---|
| `Finance/MoneyValue` | `MoneyValue` | locale-aware amount | `size`, `kind`, `sign`, `privacy`, `currency` | yes |
| `Finance/BalanceSummary` | `BalanceSummary` | available/total balance context | `state=fresh|stale|partial|unavailable` | yes |
| `Finance/TransactionRow` | `TransactionRow` | transaction item | `direction`, `pending`, `category`, `review` | yes |
| `Finance/BudgetProgress` | `BudgetProgress` | spent vs budget | `state=normal|near|over|unknown` | yes |
| `Finance/CashFlowChart` | `CashFlowChart` | time-series income/expense/balance | `range`, `granularity`, `state` | restricted |
| `Finance/CategoryBreakdown` | `CategoryBreakdown` | categorized spend | `chart=bar|donut|list`, `state` | restricted |
| `Finance/ComparisonTable` | `ComparisonTable` | compare scenarios/options | `columns=2|3`, `recommended`, `disclosure` | yes |
| `Finance/CalculationDisclosure` | `CalculationDisclosure` | formula, inputs, assumptions | `expanded`, `status` | yes |
| `Finance/DataFreshness` | `DataFreshness` | source and synchronization | `fresh|stale|syncing|failed|partial` | yes |
| `Finance/LifeEventCost` | `LifeEventCost` | PRD life-event cost composition | `confirmed|estimated|missing` | yes |
| `Finance/PlanDelta` | `PlanDelta` | before/after plan change | `increase|decrease|mixed` | yes |
| `Finance/LegalNotice` | `LegalNotice` | product-approved disclosure text | `inline|section`, `severity` | host content only |

## Finance/MoneyValue

```ts
type MoneyValueProps = {
  value: number;
  currency: string;
  kind: 'observed' | 'calculated' | 'estimated' | 'user_entered';
  sign?: 'auto' | 'always' | 'never';
  privacy?: 'visible' | 'masked';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  label: string;
  asOf?: string;
};
```

- Use `Intl.NumberFormat`; KRW defaults to zero decimal digits unless product data requires otherwise.
- Screen-reader text includes sign, currency, and kind: “예상 지출, 15만 원”.
- Never convey positive/negative only by red/green. Use sign, direction label, and optional arrow.
- Masking retains an accessible privacy label and must not leak the amount through DOM labels or analytics.

## Finance/BalanceSummary

Order: label → amount → definition (“예정 지출 반영 후”) → freshness/source → optional drill-down. Partial or stale data cannot use the same visual confidence as fresh data.

States:

- `fresh`: normal surface, exact timestamp available in disclosure.
- `stale`: warning label, last successful sync, refresh action.
- `partial`: lists missing connections/data ranges and qualifies aggregate.
- `unavailable`: hides fabricated total and presents recovery.

## Finance/BudgetProgress

- Show spent, remaining, budget, period, and calculation timestamp.
- Threshold is policy-driven, not hard-coded in the component. UI receives `normal | near | over | unknown`.
- Progress greater than 100% remains understandable: bar caps visually while text shows the overage.
- Unknown data renders no misleading percentage.
- Screen-reader summary: “이번 달 식비 40만 원 중 32만 원 사용, 80퍼센트, 8만 원 남음.”

## Charts

### CashFlowChart

- Maximum three simultaneous primary series on compact screens.
- Uses `chart.series1–3`; markers/line styles distinguish series without color.
- Axis labels never show ambiguous compact notation in approval contexts.
- Provide a one-sentence summary and accessible data table.
- Tooltip is keyboard reachable and persists on focus.
- Missing intervals use a gap, not a zero.

### CategoryBreakdown

- Default to sorted bars/list for precise comparison. Donut is optional for ≤5 categories and always paired with a list.
- “기타” aggregation threshold is product-configurable and disclosed.
- AI-inferred categories are marked and correctable if the existing PRD supports correction; otherwise show a non-editable provenance label.

## Finance/ComparisonTable

- Column headers identify scenario and date basis.
- Recommended option, when provided by approved logic, includes reasons; it is not preselected for a material action.
- Rows include total cost, near-term impact, long-term impact, assumptions, and missing data when relevant.
- On compact screens transform into repeated labeled scenario blocks while preserving comparison order.

## Finance/CalculationDisclosure

Required fields:

```ts
type CalculationModel = {
  resultId: string;
  formulaLabel: string;
  inputs: Array<{label: string; value: string; source: string; asOf?: string}>;
  assumptions: string[];
  exclusions: string[];
  calculatedAt: string;
  version: string;
};
```

The collapsed label says “계산 근거 보기,” not an opaque info icon. Changes to inputs invalidate prior approval.

## Finance/DataFreshness

Connection states map to operational meaning:

| State | Copy content | Allowed downstream behavior |
|---|---|---|
| fresh | source + last updated | normal |
| syncing | current progress + preserved prior snapshot | view prior data; no duplicate sync |
| stale | last successful update + implication | analysis qualified; material action may require refresh |
| failed | error category + retry safety | no fabricated values |
| partial | missing source/range | partial aggregate explicitly labeled |

## Finance/LifeEventCost

Supports the existing PRD journey for an unexpected event. It composes known/estimated transport, event contribution, and other allowed expense inputs without inventing a new workflow.

- Every line item labels source and observed/estimated/user-entered kind.
- Total says “예상 총비용” when any item is estimated.
- Missing required inputs remain visible; zero is not substituted.
- Scenario changes are simulations until the user approves a plan update through `Agent/ApprovalRequest`.

## Finance/PlanDelta

Shows current → proposed values, effective date, downstream impact, and unchanged items. Screen-reader text reads both values. A removed amount is explicit; strikethrough is decorative only.

## Financial edge-state checklist

- Duplicate/pending transactions; refund/reversal; foreign currency and exchange-rate timestamp.
- Account disconnected; consent expired; partial date range; delayed source; inconsistent source totals.
- Calendar event changed/cancelled; price/transport result unavailable; API quota/rate limit.
- Currency rounding; negative/zero; extremely large values; privacy masking; missing category.
- Task retried after timeout; unknown commit state; partial success across sources.

UI does not resolve policy ambiguities. It exposes the state and routes to the PRD-defined recovery/approval path.

