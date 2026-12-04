import { relay } from "../../../relay.mjs";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const { CLOUDFLARE_ACCOUNT_ID: account, EDITBOX_D1_DATABASE_ID: database, EDITBOX_D1_TOKEN: token } = process.env;
  if (!account || !database || !token) {
    return Response.json({ error: "Pairing storage is not configured on this host. For local pairing, launch Start EditBox.cmd." }, { status: 503 });
  }
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/d1/database/${encodeURIComponent(database)}/query`;
  const db = {
    prepare(sql: string) {
      return {
        bind(...params: unknown[]) {
          async function execute() {
            const response = await fetch(endpoint, {
              method: "POST",
              cache: "no-store",
              headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
              body: JSON.stringify({ sql, params })
            });
            if (!response.ok) throw new Error("Storage request failed");
            const body = await response.json() as { success: boolean; result?: { success: boolean; results: Record<string, unknown>[]; meta: { changes: number } }[] };
            if (!body.success || !body.result?.[0]?.success) throw new Error("Storage query failed");
            return body.result[0];
          }
          return { run: execute, all: execute, first: async () => (await execute()).results[0] ?? null };
        }
      };
    }
  };
  try {
    return await relay(request, db);
  } catch {
    return Response.json({ error: "Pairing storage is unavailable. Check the database connection and pairing tables." }, { status: 503 });
  }
}
