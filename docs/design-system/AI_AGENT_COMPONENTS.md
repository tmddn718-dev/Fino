# FINO AI Agent component specification

The source inspiration is Bezier’s explicit conversation/feedback/state inventory in `bezier(1).md`, while `toss(3).md` informs restraint and hierarchy. No Channel Talk/Toss brand styling or product behavior is copied. FINO’s agent state, approval, provenance, and recovery contracts are new proposals based on the existing PRD.

## Agent principles

- The agent is assistive, not authoritative.
- Generated analysis is visually distinct from observed financial data.
- The user can inspect evidence, edit assumptions, reject proposals, cancel where safe, and recover from failure.
- Conversation consent is not execution approval.
- External effects occur only through host-controlled tools and policy.

## Inventory

| Canonical ID | React | Variants/properties | A2UI |
|---|---|---|---|
| `Agent/PinoMascot` | `PinoMascot` | `state`, `tone`, `size`, accessible `label` | host shell |
| `Agent/ConversationMessage` | `ConversationMessage` | `role=user|assistant|system`, `state`, `attachments`, `actions` | host shell |
| `Agent/Composer` | `AgentComposer` | `mode=text|attachment`, `state`, `permissions` | no |
| `Agent/AIAnalysis` | `AIAnalysis` | `state=complete|partial|stale|error`, `disclosure`, `citations` | yes |
| `Agent/SourceCitation` | `SourceCitation` | `sourceType`, `freshness`, `permission` | yes |
| `Agent/Plan` | `AgentPlan` | `status`, `steps`, `currentStep`, `interruptible` | yes |
| `Agent/ApprovalRequest` | `ApprovalRequest` | `risk=R2|R3`, `status`, `expiresAt` | host-gated |
| `Agent/TaskStatus` | `TaskStatus` | `state`, `progress`, `startedAt`, `updatedAt` | yes |
| `Agent/ToolCallStatus` | `ToolCallStatus` | `toolType`, `state`, `retryable`, `commitState` | host-gated |
| `Agent/ConnectionStatus` | `ConnectionStatus` | `connected|syncing|stale|expired|error|disconnected` | yes |
| `Agent/RecoveryPanel` | `RecoveryPanel` | `errorType`, `preservedState`, `actions` | yes |
| `Agent/HumanControlBar` | `HumanControlBar` | `cancel`, `pause`, `resume`, `review` | host only |

## PinoMascot

- The prototype uses a decorative blue 3D render at 32, 48, 64, 80, 96, and 192 CSS px. The transparent WebP falls back to PNG, then the surrounding text and controls.
- The home guide uses an inline disclosure in the desktop context column or after the mobile briefing. Opening it reveals a link to the existing conversation.
- Images adjacent to text use an empty alt. Onboarding may play a one-time entrance animation when reduced motion is off. Chat, home guidance, and approval images are static.
- Use FINO_PINO_CHARACTER_PRD_v1.0.md for verified financial tones, agent state mapping, and future model delivery. The prototype uses existing text for financial evidence and approvals.

## ConversationMessage and Composer

- Assistant messages use neutral text; AI-origin is indicated by label/avatar and `surface.ai` only where a bounded analysis block begins.
- System messages are reserved for operational state, not marketing.
- Streaming text maintains stable reading order. A live region announces completion, not every token.
- Attachments display type, name, size, upload/scan state, remove action, and privacy notice when relevant.
- Composer states: idle, composing, uploading, sending, offline, permission-required, rate-limited, error. Draft text survives recoverable errors.

## Agent/AIAnalysis

Structure:

1. concise result;
2. distinction between facts and interpretation;
3. assumptions/missing data;
4. recommendation if applicable;
5. sources and generated timestamp;
6. next action, if within PRD scope.

`partial` and `stale` states show warning semantics above the recommendation. The component does not use a confident tone when critical inputs are absent.

## Agent/SourceCitation

Each citation contains human-readable source, data range or update time, permission context, and a stable internal reference. External URLs are host-validated. Sensitive identifiers are masked. Citations never expose API keys, raw prompts, internal chain-of-thought, or unredacted personal data.

## Agent/Plan and TaskStatus

State machine:

```text
draft → preparing → awaiting_approval → queued → running
                                      ↘ cancelled
running → succeeded | partially_succeeded | failed | cancel_pending
cancel_pending → cancelled | succeeded | failed
```

- Plan steps describe outcomes, not hidden model reasoning.
- The current step and most recent update are visible.
- Background/scheduled work shows next run and notification rule defined by the PRD.
- “Cancel” distinguishes stopping future steps from undoing completed effects.

## Agent/ApprovalRequest

Required fields:

```ts
type ApprovalRequestModel = {
  approvalId: string;
  risk: 'R2' | 'R3';
  actionLabel: string;
  targetLabel: string;
  before: Array<{label: string; value: string}>;
  after: Array<{label: string; value: string}>;
  effects: string[];
  dataScope?: string[];
  recipient?: string;
  reversible: boolean;
  undoWindow?: string;
  expiresAt: string;
  payloadDigest: string;
};
```

Rules:

- Approval is an explicit button on the review surface, not a quick-reply guess.
- Button label names action and value/target when concise.
- Editing any material input changes `payloadDigest` and invalidates approval.
- Double submission is prevented; the execution id is shown in status details.
- R3 requires step-up confirmation and permission review according to product policy.
- The component does not claim a transaction or plan changed until host execution confirms it.

## ToolCallStatus and ConnectionStatus

Tool calls are translated into user language (“캘린더 일정을 확인하는 중”), with technical details behind disclosure where appropriate.

| Condition | Required UI |
|---|---|
| permission expired | affected data, reconnect action, what remains stored |
| rate limited | retry time or neutral wait guidance; no rapid retry loop |
| timeout / commit unknown | “완료 여부 확인 중”; disable unsafe duplicate execution |
| partial success | completed and failed substeps, preserved result, scoped retry |
| invalid response | no fabricated fallback value; retry/alternate input |
| disconnected | consequences and reconnect path; destructive disconnect requires review |

## RecoveryPanel

Copy answers four questions: what happened, what was preserved, what may have changed, and what the user can do. Actions may include retry, review inputs, reconnect, use manual input, or contact support only when the existing product provides that route.

## HumanControlBar

- Appears during long-running or scheduled work when the PRD allows pause/cancel.
- Pause stops new steps, not necessarily an in-flight external operation.
- Resume revalidates data freshness and approval scope.
- Review opens the latest evidence and event log intended for the user.

## Agent accessibility and content

- Product copy uses concise Korean `해요체`; errors do not blame the user.
- Status is conveyed by text first, color/icon second.
- Dynamic status announcements are throttled and use `aria-live=polite` by default.
- The screen-reader reading order follows message → evidence → proposal → approval.
- Do not use animated typing dots as the sole progress signal; include a text label.

## Security boundary

Agent components are presentation. They cannot authorize tools, store credentials, or enforce policy alone. The host validates identity, permission, approval digest, tool allowlist, rate limits, idempotency, and audit events. UI hides neither uncertainty nor partial failure.

