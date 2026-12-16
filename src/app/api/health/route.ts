import { connection } from "next/server";
import { getServerEnv } from "@/lib/env";

/**
 * Health check for Docker and uptime monitors. Public (see `src/proxy.ts`), so it reveals
 * nothing but whether the server is up and its configuration is valid. It does not call Notion:
 * `pnpm notion:doctor` checks the database.
 */
export async function GET() {
  // Read env at request time, not during `next build` (which runs with no env).
  await connection();
  let ok = true;
  try {
    getServerEnv();
  } catch {
    ok = false;
  }
  return Response.json(
    { status: ok ? "ok" : "misconfigured" },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
