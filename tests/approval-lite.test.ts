import { describe, expect, it } from "vitest";
import {
  approveRequest,
  enqueueApproval,
  getExecutableAction,
  inferRisk,
  MemoryApprovalStore,
  rejectRequest
} from "../src/index.js";

describe("AI Agent Approval Queue Kit Lite", () => {
  it("infers high risk for send actions", () => {
    expect(inferRisk("send_email")).toBe("high");
  });

  it("auto-approves low-risk read actions", async () => {
    const store = new MemoryApprovalStore();
    const request = await enqueueApproval(store, {
      actionName: "read_profile",
      arguments: {},
      requestedBy: "agent"
    });
    expect(request.status).toBe("approved");
  });

  it("queues high-risk actions", async () => {
    const store = new MemoryApprovalStore();
    const request = await enqueueApproval(store, {
      actionName: "send_email",
      arguments: { to: "customer@example.com" },
      requestedBy: "agent"
    });
    expect(request.status).toBe("pending");
  });

  it("blocks execution before approval", async () => {
    const store = new MemoryApprovalStore();
    const request = await enqueueApproval(store, {
      actionName: "send_email",
      arguments: {},
      requestedBy: "agent"
    });
    await expect(getExecutableAction(store, request.id)).rejects.toThrow("not executable");
  });

  it("allows execution after approval", async () => {
    const store = new MemoryApprovalStore();
    const request = await enqueueApproval(store, {
      actionName: "send_email",
      arguments: {},
      requestedBy: "agent"
    });
    await approveRequest(store, request.id, "reviewer");
    await expect(getExecutableAction(store, request.id)).resolves.toMatchObject({ status: "approved" });
  });

  it("does not execute rejected actions", async () => {
    const store = new MemoryApprovalStore();
    const request = await enqueueApproval(store, {
      actionName: "send_email",
      arguments: {},
      requestedBy: "agent"
    });
    await rejectRequest(store, request.id, "reviewer");
    await expect(getExecutableAction(store, request.id)).rejects.toThrow("rejected");
  });
});
