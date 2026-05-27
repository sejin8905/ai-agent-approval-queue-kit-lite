import {
  approveRequest,
  enqueueApproval,
  getExecutableAction,
  MemoryApprovalStore
} from "../src/index.js";

const store = new MemoryApprovalStore();

const queued = await enqueueApproval(store, {
  actionName: "send_email",
  arguments: { to: "customer@example.com" },
  requestedBy: "agent"
});

console.log("Queued:", queued.status);

try {
  await getExecutableAction(store, queued.id);
} catch (error) {
  console.log("Blocked:", (error as Error).message);
}

await approveRequest(store, queued.id, "reviewer");
console.log("Executable:", (await getExecutableAction(store, queued.id)).actionName);
