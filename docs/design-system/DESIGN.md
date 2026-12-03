# FINO implementation design rules

This file is the concise build contract for designers, engineers, and AI coding agents. The full rationale lives in `FINO_DESIGN_SYSTEM.md`.

## Scope lock

Implement only functionality present in the FINO PRD. Do not turn a visual affordance into a new product capability. Preserve API priorities, approval requirements, financial policy, consent boundaries, representative journeys, and failure/recovery behavior.

## Source boundary

- From `toss(3).md`: use hierarchy, whitespace, flat surfaces, 4 px spacing, restrained motion, and role-based tokens.
- From `bezier(1).md`: use explicit conversational, form, overlay, task, and status states across light/dark modes.
- From `banksalad.md`: use tabular numerals, flat/outlined financial groups, and readable financial visualization patterns.
- Do not copy source brand colors, logos, proprietary assets/fonts, product flows, marketing/legal copy, or exact layouts.
- Everything prefixed `FDS`, `Fino`, `Agent`, `Finance`, or `A2UI` in this package is a new FINO proposal.

## Build rules

1. Import semantic/component tokens from `design-tokens.json`; never hard-code raw brand hex in components.
2. Use `Primary #365DC9` for product identity and main action, `Secondary/AI #756BD0` for generated analysis, and `Tertiary #7496DC` for supporting charts—not for semantic status.
3. Use `secondary.600`, not the `#756BD0` anchor, behind normal-size white control text.
4. Use Pretendard and tabular numerals for all money, dates, rates, balances, and tables.
5. Keep one primary action per surface. Button labels name the action and object.
6. Use flat surfaces or 1 px borders. Shadows appear only on dialogs, sheets, popovers, and floating controls.
7. Avoid nested cards. Prefer section spacing, dividers, or list grouping.
8. Avoid decorative gradients, excess badges, redundant icons, and color-only meaning.
9. Separate observed financial facts from AI inference visually and semantically.
10. Every remote/data component implements loading, empty, stale, partial, error, permission-denied, and recovered states when applicable.

## Required composition

```text
PageShell
├─ PageHeader / Navigation
├─ Financial fact region (neutral or primary semantics)
├─ AI analysis region (surface.ai + disclosure)
├─ User decision region (comparison or editable simulation)
└─ Approval / recovery region (risk-dependent)
```

On mobile, regions are a single reading-order column. On desktop, a two-pane layout is allowed only when DOM and focus order remain coherent: facts/content first, agent/context second.

## Financial value contract

Every material amount includes:

```ts
type FinancialValue = {
  amount: number;
  currency: 'KRW' | string;
  kind: 'observed' | 'calculated' | 'estimated' | 'user_entered';
  asOf?: string;       // ISO-8601
  sourceLabel?: string;
  previousAmount?: number;
  trend?: 'up' | 'down' | 'flat' | 'unknown';
};
```

Render currency with locale-aware formatting. Never abbreviate a material approval amount. Negative values include a minus sign and accessible wording. Trend color is supplemented with arrow/text.

## AI output contract

Every analysis includes:

```ts
type AIAnalysisModel = {
  summary: string;
  facts: Array<{label: string; value: string; sourceId: string}>;
  assumptions: string[];
  recommendation?: string;
  generatedAt: string;
  citations: Array<{id: string; label: string; updatedAt?: string}>;
};
```

Do not present inference as an account fact. Keep “근거 보기” available. If source data is stale or partial, render warning semantics and qualify the conclusion.

## Approval contract

Use `ApprovalRequest` for R2/R3 actions. It must show action, target, before/after, side effects, permission/data scope, and cancel path. Approval is single-use, expires when inputs or action scope change, and is not reusable after failure unless the review screen is shown again.

## A2UI rules

- Render only IDs in `A2UI_CATALOG.md` through the registry in `COMPONENT_MAPPING.md`.
- Validate JSON against schema, strip unknown properties, enforce item/depth/character limits, and log schema version.
- Generated UI cannot inject HTML/CSS/JS, fetch arbitrary URLs, read secrets, change tokens, or bypass route/permission guards.
- R2/R3 action events emit an intent; host policy performs authorization and execution.
- Invalid payloads fall back to a text explanation plus safe recovery action.

## Responsive rules

- Breakpoints: compact `<600`, medium `600–1023`, expanded `≥1024`.
- Insets: 20 px compact (16 px at very narrow widths), 24–32 px medium, 32–48 px expanded.
- Minimum target: 44×44 CSS px; primary mobile controls: 52 px high.
- Do not horizontally scroll primary financial content. Tables transform to labeled rows or opt into an accessible scroll container.
- Respect safe-area insets for bottom actions and chat composers.

## Accessibility definition of done

- WCAG 2.2 AA: normal text 4.5:1, large text 3:1, UI boundaries/graphics 3:1.
- Complete keyboard operation with visible focus and logical order.
- Status changes use a polite live region; urgent blocking errors use assertive only when necessary.
- Charts include summary, data table, and non-color series identification.
- Light/dark, 200% text zoom, 400% page zoom/reflow, reduced motion, screen-reader labels, and Korean long-copy tests pass.

## Acceptance checklist

- [ ] No raw hex in component source except token generation/tests.
- [ ] Fixed UI and A2UI use the same React registry.
- [ ] Facts, estimates, assumptions, and recommendations are labeled.
- [ ] Material changes require the correct approval tier.
- [ ] All async and API connection states are represented.
- [ ] Contrast pairs are covered by the token audit.
- [ ] Figma variant/property names match `COMPONENT_MAPPING.md`.
- [ ] No FINO PRD feature was added, removed, or silently altered.

