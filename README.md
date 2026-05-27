# AI Agent Approval Queue Kit Lite

Free Lite TypeScript starter for putting risky AI agent actions into an approval queue before execution.

This Lite repo shows the basic pattern:

- create an approval request
- queue high-risk actions
- block execution before approval
- approve a request
- execute only after approval
- keep a small audit trail

## Quickstart

```bash
pnpm install
pnpm test
pnpm run dev
```

## Example

```ts
import {
  approveRequest,
  enqueueApproval,
  getExecutableAction,
  MemoryApprovalStore
} from "./src/index.js";

const store = new MemoryApprovalStore();

const queued = await enqueueApproval(store, {
  actionName: "send_email",
  arguments: { to: "customer@example.com" },
  requestedBy: "agent"
});

await approveRequest(store, queued.id, "reviewer");
await getExecutableAction(store, queued.id);
```

## Lite vs Paid Kit

The paid Gumroad kit adds:

- policy evaluation helpers
- risk inference
- idempotency key handling
- request expiry
- cancellation/rejection flows
- redacted approval previews
- audit event helper
- tamper-evident approval tokens
- Markdown approval reports
- Next.js route reference
- failure demo
- token demo
- production checklist
- commercial source-code license

Paid kit:

https://archinode.gumroad.com/l/ai-agent-approval-queue-kit

## Important

This is starter source code, not a hosted SaaS or production compliance system. Review, test, and adapt it before using it with real users, payments, regulated data, or privileged tools.

Created by ArchiNode.
