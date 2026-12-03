# FINO responsive layout and accessibility guide

## Reference boundary

The 4 px spacing, large touch targets, flat hierarchy, and adaptive theme approach are informed by patterns documented in `toss(3).md`, `bezier(1).md`, and `banksalad.md`. The breakpoints, layouts, contrast choices, and accessibility rules here are new FINO proposals.

## Responsive foundation

| Class | Viewport | Page inset | Layout |
|---|---:|---:|---|
| Compact | `<600px` | 20 px; 16 px below 360 px | single column; bottom actions/sheets |
| Medium | `600–1023px` | 24–32 px | single wide column or supporting rail |
| Expanded | `≥1024px` | 32–48 px | max 1200 px; optional 720 px content + 360 px agent/context rail |

Breakpoints respond to content, not device names. Container queries may refine a component without changing its semantic structure.

### Shells

- Mobile: top app bar, single reading column, bottom-safe primary action/composer.
- Desktop: persistent navigation may appear; main facts/content precede agent/context in DOM and focus order.
- Chat + A2UI: compact stacks conversation, generated UI, approval. Expanded may show generated UI beside conversation only when both retain independent headings and a coherent tab/focus order.
- Dialog at medium/expanded becomes BottomSheet on compact, using the same content model.

### Reflow rules

- No horizontal page scroll at 320 CSS px or 400% zoom.
- Primary tables transform into labeled row groups. If comparison requires horizontal scroll, use a named region with keyboard-accessible scrolling and sticky row labels where feasible.
- Charts resize without clipped labels; compact view reduces points/labels, not underlying accessible data.
- Cards never become multi-column if text/amounts would truncate. Minimum useful card width: 280 px.
- Long Korean copy uses `word-break: keep-all` with safe overflow fallback; material values and action labels do not ellipsize.
- Safe areas: apply `env(safe-area-inset-*)` to fixed bottom actions and composer.

## WCAG 2.2 AA target

FINO targets WCAG 2.2 Level AA for web and equivalent native-platform expectations.

### Contrast

- Normal text: at least 4.5:1.
- Large text (≥24 px regular or ≥18.66 px bold): at least 3:1.
- Meaningful UI boundaries, focus indicators, and chart graphics: at least 3:1 against adjacent colors.
- Disabled controls are exempt from text contrast but must remain identifiable; do not place essential information only in disabled styling.

Verified anchor/role pairs (sRGB calculation, rounded):

| Foreground | Background | Ratio | Use |
|---|---|---:|---|
| Primary `#365DC9` | White `#FFFFFF` | 5.89:1 | text/icon, filled CTA with white reversed |
| AI anchor `#756BD0` | White | 4.40:1 | fails normal-text 4.5 threshold; use only large text/non-text accent |
| AI control `#6559BD` | White | 5.65:1 | filled AI control with normal white text |
| Tertiary `#7496DC` | White | 2.94:1 | non-text supporting visualization only, paired with marker/pattern |
| Text primary `#17233B` | White | 15.67:1 | body/headings |
| Text secondary `#64708A` | White | 4.97:1 | secondary text |
| Success `#187A52` | White | 5.32:1 | status text/icon |
| Warning `#926000` | White | 5.39:1 | status text/icon; 4.95:1 on warning-soft |
| Error `#BE3434` | White | 5.63:1 | status text/icon; 4.96:1 on error-soft |
| Info `#246BCE` | White | 5.16:1 | status text/icon |
| Dark secondary `#AEB9D0` | Dark surface `#111622` | 9.17:1 | secondary dark text |
| Dark primary action `#91ACFF` | Dark surface | 8.22:1 | action/link in dark mode |
| Dark AI `#B9B0FF` | Dark surface | 9.23:1 | AI text/accent in dark mode |
| Dark tertiary `#AFC5F4` | Dark surface | 10.43:1 | chart/visualization |

The token file is canonical. CI must calculate all semantic foreground/background pairs; the table is documentation, not a substitute for automated checks.

### Color and charts

- Never encode state, trend, source, or selected series with color alone.
- Add text, icon, line dash, point marker, hatch, or direct label.
- Provide chart title, concise insight, data table, source, range, and freshness.
- Tooltips open with pointer and keyboard focus; content remains available without hover.

### Keyboard and focus

- All functions work with keyboard alone. Tab follows DOM order; arrow keys operate composite widgets according to ARIA patterns.
- Focus indicator: 2 px, 2 px offset, ≥3:1 contrast against adjacent colors; never clipped by overflow.
- Skip link targets main content. Expanded two-pane UI provides headings/landmarks for conversation, financial content, and agent context.
- Dialog/sheet traps focus and restores it. Toasts never steal focus.
- Avoid positive `tabindex`; do not make non-interactive cards focusable.

### Screen readers and live updates

- Use native elements first. Accessible names describe the action, e.g. “교통비 예상값 수정”.
- Financial values expose currency, sign, kind, and label; visual separators are not read as punctuation noise.
- `aria-live=polite` announces task completion, validation summary, and connection changes. Streaming tokens and rapidly changing progress are throttled.
- Critical blocking errors may use assertive announcement once; repeated retries do not spam.
- Approval review begins with a heading and concise effect summary; before/after values are programmatically labeled.

### Forms and errors

- Visible labels persist. Required state appears in text, not only an asterisk.
- Error summary links to invalid fields; each field has specific corrective copy.
- Preserve valid values after server/API error.
- Consent checkboxes are never preselected. Permission scope is readable before connection.
- Slider inputs include a precise numeric input/value and keyboard instructions where nonstandard.

### Motion, time, and cognitive load

- Respect `prefers-reduced-motion`; remove transforms, parallax, shimmer, and nonessential number tweening.
- No interaction requires a gesture path or drag alone.
- Timeouts warn before expiry and permit extension where security policy allows. Approval expiry is explicit and never silently auto-renewed.
- Avoid auto-advancing carousels. Keep one primary task and use progressive disclosure for calculation detail.

### Zoom, text, language

- Pass 200% text zoom and 400% browser zoom/reflow without loss of content/function.
- Use relative units for type/line height where implemented; minimum product body is 15 px with 22 px line height.
- Support Korean long words, mixed Latin/account identifiers, and locale-formatted dates/numbers.
- Do not justify body text. Keep line length around 45–75 characters on expanded screens.

## Light/dark requirements

- Both modes preserve semantic meaning and hierarchy; dark is not a simple inversion.
- Images/illustrations receive appropriate dark assets or neutral containers.
- Elevation in dark mode uses surface contrast plus subtle shadow; borders remain visible.
- System preference is default. Theme changes do not reset form/chat state.

## Test matrix

| Area | Required checks |
|---|---|
| Viewports | 320, 360, 390, 600, 768, 1024, 1280, 1440 px |
| Themes | Light, Dark, forced-colors/high-contrast where supported |
| Input | touch, mouse, keyboard, switch-control equivalent |
| Assistive tech | VoiceOver/Safari, TalkBack/Chrome, NVDA/Firefox or Chrome |
| Scaling | 200% text, 400% zoom/reflow, OS large text |
| Motion | normal and reduced motion |
| Content | long Korean, empty, loading, stale, partial, error, permission denied, huge/negative/zero amount |
| Agent | streaming, plan, approval expired, duplicate submit, partial success, unknown commit, cancel pending |

## Release checklist

- [ ] Semantic HTML/roles and heading/landmark order verified.
- [ ] All controls have accessible name, state, and description.
- [ ] Keyboard and focus restoration pass.
- [ ] Contrast audit passes for both themes and all states.
- [ ] Charts have nonvisual equivalent and non-color encoding.
- [ ] Zoom/reflow and long-copy tests pass.
- [ ] Async updates are announced without noise.
- [ ] Approval and recovery flows are understandable without visual context.
- [ ] No source-system brand asset, proprietary copy, or inaccessible documented combination was imported.

