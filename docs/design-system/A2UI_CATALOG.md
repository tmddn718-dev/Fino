# FINO A2UI component catalog

## Purpose

FINO A2UI is a constrained declarative presentation layer. It composes the same React components used by fixed product UI. It does not generate arbitrary interface code and does not expand FINO’s PRD scope.

The catalog is a new FINO proposal. It applies the source systems’ reusable-component and explicit-state lessons without importing their brand or product behavior.

## Envelope

```ts
type A2UIDocument = {
  schemaVersion: '1.0';
  documentId: string;
  generatedAt: string;
  locale: 'ko-KR';
  theme: 'system' | 'light' | 'dark';
  title: string;
  dataFreshness?: {
    state: 'fresh' | 'stale' | 'partial' | 'unknown';
    asOf?: string;
  };
  body: A2UINode[];
  actions?: A2UIAction[];
};
```

Global limits: maximum depth 6, nodes 60, actions 8, table rows 50, chart points 120, string length 2,000 characters per field, and total validated payload 100 KB. Product implementation may lower these limits.

## Allowed node catalog

| A2UI type | React renderer | Purpose | Allowed children | Risk |
|---|---|---|---|---|
| `layout.stack` | `Stack` | vertical/horizontal grouping | any catalog node | R0 |
| `layout.section` | `Section` | titled semantic region | any catalog node | R0 |
| `content.text` | `Text` | plain copy | none | R0 |
| `content.keyValue` | `KeyValueList` | labeled values | none | R0 |
| `core.card` | `Card` | bounded grouping | content/finance/agent display nodes | R0 |
| `core.listRow` | `ListRow` | read-only or host navigation intent | none | R0/R1 |
| `core.badge` | `Badge` | compact status/category | none | R0 |
| `core.inlineAlert` | `InlineAlert` | warning/error/info | safe action only | R0 |
| `core.progress` | `Progress` | task/data progress | none | R0 |
| `core.emptyState` | `EmptyState` | explicit empty result | safe action | R0 |
| `core.errorState` | `ErrorState` | recoverable failure | retry/reconnect intent | R0/R1 |
| `input.text` | `TextField` | bounded user input | none | R1 |
| `input.choice` | `RadioGroup` / `SegmentedControl` | small option set | none | R1 |
| `input.slider` | `Slider` + numeric value | simulation input | none | R1 |
| `finance.moneyValue` | `MoneyValue` | financial amount | none | R0 |
| `finance.balanceSummary` | `BalanceSummary` | aggregate fact | display nodes | R0 |
| `finance.budgetProgress` | `BudgetProgress` | budget state | none | R0 |
| `finance.comparison` | `ComparisonTable` | scenario comparison | disclosure | R1 |
| `finance.cashFlowChart` | `CashFlowChart` | bounded time series | none | R0/R1 |
| `finance.categoryBreakdown` | `CategoryBreakdown` | bounded category data | none | R0/R1 |
| `finance.calculation` | `CalculationDisclosure` | formula/evidence | none | R0/R1 |
| `finance.lifeEventCost` | `LifeEventCost` | existing PRD event simulation | none | R1 |
| `finance.planDelta` | `PlanDelta` | before/after display | none | R1/R2 display |
| `agent.analysis` | `AIAnalysis` | generated interpretation | citations/disclosure | R0/R1 |
| `agent.citation` | `SourceCitation` | provenance | none | R0 |
| `agent.plan` | `AgentPlan` | visible work plan/status | task status | R0 |
| `agent.taskStatus` | `TaskStatus` | execution state | none | R0 |
| `agent.connectionStatus` | `ConnectionStatus` | API connection state | safe intent | R0/R1 |
| `agent.recovery` | `RecoveryPanel` | recovery options | safe intents | R0/R1 |
| `agent.approvalPlaceholder` | host `ApprovalRequest` | references a server-created approval | none | R2/R3 host-gated |

## Prohibited output

- Raw HTML, Markdown HTML, CSS, JavaScript, SVG, iframe, data URI, executable link, arbitrary image URL, arbitrary network request.
- Token override, font download, custom color, custom spacing, z-index, fixed positioning, or focus-order override.
- Account number, token, API key, secret, or unmasked sensitive identifier.
- Free-form tool name, API endpoint, database query, route mutation, or recipient.
- A “confirm” node that directly executes R2/R3. Generated output may only reference a valid server-created approval ID.
- Unsupported feature, financial promise, guaranteed saving/benefit, or fabricated data.

## Action model

```ts
type A2UIAction = {
  id: string;
  label: string;
  kind: 'set_input' | 'submit_simulation' | 'open_disclosure' | 'navigate_host' |
        'retry_safe' | 'reconnect_host' | 'request_approval_review';
  target: string;
  payload?: Record<string, string | number | boolean>;
};
```

- Renderer emits an intent; host resolves the target through an allowlist.
- `navigate_host` accepts route IDs, never URLs.
- `retry_safe` is available only when host policy marks the operation idempotent or confirms no prior commit.
- `request_approval_review` opens a host-owned review using an opaque approval ID. The document cannot set amount, recipient, permission scope, or approval state.

## Example: life-event simulation

```json
{
  "schemaVersion": "1.0",
  "documentId": "a2ui_example_life_event",
  "generatedAt": "2026-12-01T09:00:00+09:00",
  "locale": "ko-KR",
  "theme": "system",
  "title": "결혼식 예상 비용",
  "dataFreshness": { "state": "partial", "asOf": "2026-12-01T08:55:00+09:00" },
  "body": [
    {
      "type": "core.inlineAlert",
      "props": { "tone": "warning", "title": "교통비는 예상값이에요", "description": "실제 예약 금액과 다를 수 있어요." }
    },
    {
      "type": "finance.lifeEventCost",
      "props": {
        "title": "친구 결혼식",
        "items": [
          { "label": "축의금", "amount": 150000, "kind": "user_entered" },
          { "label": "교통비", "amount": 79600, "kind": "estimated", "sourceLabel": "ODsay" }
        ],
        "currency": "KRW"
      }
    },
    {
      "type": "finance.calculation",
      "props": {
        "formulaLabel": "축의금 + 예상 교통비",
        "assumptions": ["기타 비용은 포함하지 않았어요."],
        "calculatedAt": "2026-12-01T09:00:00+09:00"
      }
    }
  ],
  "actions": [
    { "id": "simulate_again", "label": "금액 다시 계산", "kind": "submit_simulation", "target": "life_event_cost" },
    { "id": "review_plan", "label": "계획 변경 검토", "kind": "request_approval_review", "target": "approval_ref_server_opaque" }
  ]
}
```

The example is illustrative UI data, not a new FINO feature or production amount.

## Validation and fallback

1. Parse as data only.
2. Verify schema/version and signature/context binding if provided by host.
3. Reject unknown node/action/property; never “best guess” an executable action.
4. Validate enums, lengths, numeric bounds, date/currency formats, node depth/count, and route/action allowlists.
5. Apply product permission and risk policy.
6. Render with shared React registry and semantic tokens.
7. Record document/schema/component versions and redacted validation outcome.

On validation failure, render a host-owned `ErrorState` with a plain-language summary and safe retry or text fallback. Do not render a partially validated approval/action surface.

## A2UI accessibility

- Generated node order is DOM/read order; visual rearrangement cannot change it.
- Sections require headings in a valid hierarchy; renderer normalizes skipped levels.
- Charts require summary and tabular alternative.
- Input errors are linked to controls; focus moves to the error summary only after submit.
- Generated live regions are not allowed; host components own announcements.

## Catalog lifecycle

- Schema uses semantic versioning. Additive optional props are minor; removals/meaning changes are major.
- Component registry logs deprecated types and provides a text-safe migration fallback.
- New catalog components require accessibility, threat-model, financial-policy, and fixed-UI parity review.

