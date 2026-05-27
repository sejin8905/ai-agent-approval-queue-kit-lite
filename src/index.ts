export type ApprovalStatus = "pending" | "approved" | "rejected";
export type ActionRisk = "low" | "high";

export interface AgentActionInput {
  actionName: string;
  arguments: Record<string, unknown>;
  requestedBy: string;
  risk?: ActionRisk;
}

export interface ApprovalRequest extends AgentActionInput {
  id: string;
  risk: ActionRisk;
  status: ApprovalStatus;
  createdAt: string;
  decidedBy?: string;
}

export class MemoryApprovalStore {
  private requests = new Map<string, ApprovalRequest>();
  private audit = new Map<string, string[]>();

  save(request: ApprovalRequest): void {
    this.requests.set(request.id, structuredClone(request));
    this.audit.set(request.id, [`created:${request.createdAt}`]);
  }

  update(request: ApprovalRequest): void {
    this.requests.set(request.id, structuredClone(request));
  }

  get(id: string): ApprovalRequest | undefined {
    const request = this.requests.get(id);
    return request ? structuredClone(request) : undefined;
  }

  addAudit(id: string, event: string): void {
    const events = this.audit.get(id) ?? [];
    events.push(event);
    this.audit.set(id, events);
  }

  listAudit(id: string): string[] {
    return [...(this.audit.get(id) ?? [])];
  }
}

export function inferRisk(actionName: string): ActionRisk {
  return /send|post|publish|delete|refund|charge|billing|webhook|exec/iu.test(actionName)
    ? "high"
    : "low";
}

export async function enqueueApproval(
  store: MemoryApprovalStore,
  input: AgentActionInput
): Promise<ApprovalRequest> {
  const risk = input.risk ?? inferRisk(input.actionName);
  const request: ApprovalRequest = {
    ...input,
    id: crypto.randomUUID(),
    risk,
    status: risk === "low" ? "approved" : "pending",
    createdAt: new Date().toISOString()
  };
  store.save(request);
  if (request.status === "pending") {
    store.addAudit(request.id, "queued");
  }
  return request;
}

export async function approveRequest(
  store: MemoryApprovalStore,
  id: string,
  reviewerId: string
): Promise<ApprovalRequest> {
  const request = requireRequest(store, id);
  if (request.status !== "pending") {
    throw new Error(`Only pending requests can be approved. Current status: ${request.status}`);
  }
  const approved: ApprovalRequest = {
    ...request,
    status: "approved",
    decidedBy: reviewerId
  };
  store.update(approved);
  store.addAudit(id, `approved:${reviewerId}`);
  return approved;
}

export async function rejectRequest(
  store: MemoryApprovalStore,
  id: string,
  reviewerId: string
): Promise<ApprovalRequest> {
  const request = requireRequest(store, id);
  if (request.status !== "pending") {
    throw new Error(`Only pending requests can be rejected. Current status: ${request.status}`);
  }
  const rejected: ApprovalRequest = {
    ...request,
    status: "rejected",
    decidedBy: reviewerId
  };
  store.update(rejected);
  store.addAudit(id, `rejected:${reviewerId}`);
  return rejected;
}

export async function getExecutableAction(
  store: MemoryApprovalStore,
  id: string
): Promise<ApprovalRequest> {
  const request = requireRequest(store, id);
  if (request.status !== "approved") {
    throw new Error(`Action is not executable. Approval status is ${request.status}.`);
  }
  store.addAudit(id, "execution_checked");
  return request;
}

function requireRequest(store: MemoryApprovalStore, id: string): ApprovalRequest {
  const request = store.get(id);
  if (!request) {
    throw new Error(`Approval request not found: ${id}`);
  }
  return request;
}
