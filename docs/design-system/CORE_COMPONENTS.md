# FINO core component specification

Core components are shared by fixed screens and A2UI. The structural restraint follows patterns observed in `toss(3).md`; state completeness and light/dark semantics are informed by `bezier(1).md`. Names, values, variants, and contracts below are new FINO proposals.

## Global component rules

- React name and Figma component name share the canonical ID shown below.
- All interactive components expose `disabled`, `loading`, focus-visible, keyboard, and accessible-name behavior where applicable.
- Sizes: `sm | md | lg`; mobile primary actions default to `lg` (52 px).
- Tone is semantic: `neutral | primary | ai | success | warning | error | info`. Brand colors never substitute for status.
- Icons are optional and meaningful. Icon-only controls require `aria-label` and at least 44×44 px target.
- Loading preserves layout; disabled is not used to hide a permission or validation error.

## Component inventory

| Canonical ID | React | Figma variants/properties | Required states | A2UI |
|---|---|---|---|---|
| `Core/Button` | `Button` | `variant=filled|tonal|outline|ghost`, `tone`, `size`, `icon`, `loading`, `disabled` | rest, hover, pressed, focus, loading, disabled | yes |
| `Core/IconButton` | `IconButton` | `variant`, `tone`, `size`, `icon`, `label`, `loading` | same as Button | restricted |
| `Core/TextField` | `TextField` | `size`, `state=default|error|success`, `label`, `helper`, `prefix`, `suffix`, `required`, `disabled` | empty, filled, focused, invalid, disabled, read-only | yes |
| `Core/TextArea` | `TextArea` | TextField properties + `resize`, `counter` | same | yes |
| `Core/Select` | `Select` | `size`, `state`, `label`, `placeholder`, `disabled` | closed, open, selected, invalid | yes |
| `Core/Checkbox` | `Checkbox` | `checked=false|true|mixed`, `state`, `disabled`, `label` | rest, hover, focus, disabled | yes |
| `Core/RadioGroup` | `RadioGroup` | `orientation`, `state`, `disabled` | selected/unselected + focus | yes |
| `Core/Switch` | `Switch` | `checked`, `disabled`, `labelPosition` | on, off, focus, disabled | restricted |
| `Core/Slider` | `Slider` | `value`, `range`, `step`, `marks`, `state`, `disabled` | drag, focus, invalid | restricted |
| `Core/Tabs` | `Tabs` | `size`, `layout=fit|scroll`, `selected`, `count` | selected, hover, focus, overflow | yes |
| `Core/SegmentedControl` | `SegmentedControl` | `items=2|3|4`, `selected`, `size` | selected, focus, disabled | yes |
| `Core/Card` | `Card` | `variant=flat|outline|ai`, `padding`, `interactive`, `selected` | default, hover/focus if interactive | yes |
| `Core/ListRow` | `ListRow` | `leading`, `title`, `description`, `trailing`, `divider`, `interactive` | default, pressed, focus, disabled | yes |
| `Core/Badge` | `Badge` | `tone`, `size`, `icon`, `label` | static | yes |
| `Core/Divider` | `Divider` | `orientation`, `inset` | static | yes |
| `Core/InlineAlert` | `InlineAlert` | `tone`, `title`, `description`, `action`, `dismissible` | static/dismissed | yes |
| `Core/Toast` | `Toast` | `tone`, `action`, `duration` | enter, visible, exit | host only |
| `Core/Dialog` | `Dialog` | `size`, `title`, `body`, `footer`, `dismissPolicy` | opening, open, closing | host only |
| `Core/BottomSheet` | `BottomSheet` | `height=content|half|full`, `dragHandle`, `dismissPolicy` | opening, open, closing | host only |
| `Core/Tooltip` | `Tooltip` | `placement`, `content`, `trigger` | hidden, visible | no mobile-critical content |
| `Core/Progress` | `Progress` | `variant=linear|circular`, `value`, `label` | determinate, indeterminate | yes |
| `Core/Skeleton` | `Skeleton` | `shape`, `width`, `height` | loading | no direct generation |
| `Core/EmptyState` | `EmptyState` | `title`, `description`, `action`, `illustration=false|true` | empty | yes |
| `Core/ErrorState` | `ErrorState` | `scope=inline|section|page`, `code`, `retry`, `support` | error, retrying | yes |

## Detailed contracts

### Core/Button

- Filled primary: cobalt background and white label; filled AI: `secondary.600`, not the `#756BD0` anchor.
- Only one filled primary button per decision surface.
- Loading keeps the original label available to assistive technology and announces progress once.
- `disabled` requires a visible explanation when the user might reasonably expect the action to work.
- Destructive actions use error tone plus review/confirmation; they never use Primary.

```ts
type ButtonProps = {
  variant: 'filled' | 'tonal' | 'outline' | 'ghost';
  tone?: 'neutral' | 'primary' | 'ai' | 'success' | 'warning' | 'error';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  leadingIcon?: IconName;
  trailingIcon?: IconName;
  children: React.ReactNode;
};
```

### Core/TextField and TextArea

- Persistent visible label; placeholder is an example, not a label.
- Error text identifies the problem and remedy. Bind with `aria-describedby` and `aria-invalid`.
- Currency inputs store a numeric value separately from formatted display and expose currency in label/suffix.
- Do not clear a valid value when an API validation call fails.

### Core/Slider

- Always pair with a numeric input/value label; slider alone is insufficient for material financial amounts.
- Arrow keys change by step; Page Up/Down may use a larger documented step; Home/End go to bounds.
- Approval summaries use the precise resulting value, not the thumb position.

### Core/Card and ListRow

- Card is a grouping surface, not default decoration. Do not nest cards more than one level.
- Interactive cards receive button/link semantics and a single destination/action. Do not nest controls inside a clickable card.
- ListRow uses a 44 px minimum target, supports Korean two-line titles, and does not truncate material amounts.

### Core/Badge and InlineAlert

- Badge is for compact state/category only. It does not replace a heading or explanation.
- Status badge includes readable text. Critical warnings use InlineAlert or ErrorState, not a tiny badge.
- `role=status` is reserved for dynamic updates; static badges do not announce on mount.

### Dialog and BottomSheet

- Dialog is preferred at medium/expanded widths; BottomSheet at compact widths. The content model is identical.
- Focus enters the title/first meaningful control, remains trapped, and returns to the invoker.
- Escape/back behavior follows risk: ordinary overlays dismiss; pending approval/execution asks before discarding only when state would be lost.
- Primary action remains visible without covering content and respects safe-area insets.

### Progress, Skeleton, EmptyState, ErrorState

- Indeterminate progress includes a text label such as “거래 내역을 불러오는 중”.
- Skeleton is used only when layout is known and never shimmers under reduced motion.
- EmptyState distinguishes “no data yet,” “filter returned none,” and “permission not granted.”
- ErrorState includes scope, preserved state, retry safety, and alternate recovery.

## Figma construction

- Use Auto Layout for all components and content-driven height.
- Boolean properties: `Has leading`, `Has trailing`, `Has description`, `Dismissible`, `Loading`.
- Instance swap: `Leading icon`, `Trailing icon` using the approved icon set.
- Text properties: `Label`, `Title`, `Description`, `Helper`.
- Variant axes use the exact lowercase values in the inventory; do not encode state in layer names.
- Component properties must not expose raw colors. Bind fills/strokes/text to FDS semantic variables.

## Core acceptance tests

- Light/dark, pointer/keyboard/touch, 200% text, long Korean labels, loading/error, and RTL-safe icon alignment where relevant.
- Accessible name/description, visible focus, no color-only state, no clipped focus ring.
- Primary/action contrast and boundary contrast satisfy `RESPONSIVE_ACCESSIBILITY.md`.

