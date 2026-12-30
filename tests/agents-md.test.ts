import { expect, it } from "vitest";
import { dynamic, GET } from "@/app/AGENTS.md/route";
import { agentBrief } from "@/lib/leads";

it("serves the shared agent brief as plain text", async () => {
  const response = GET();
  expect(response.status).toBe(200);
  expect(response.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
  expect(await response.text()).toBe(agentBrief);
});

it("is generated at build time", () => {
  expect(dynamic).toBe("force-static");
});
