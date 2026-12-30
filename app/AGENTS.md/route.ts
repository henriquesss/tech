import { agentBrief } from "@/lib/leads";

// Written once at build time, like the pages.
export const dynamic = "force-static";

export const GET = () =>
  new Response(agentBrief, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
