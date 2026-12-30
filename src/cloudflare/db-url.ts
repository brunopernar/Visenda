import { env } from "cloudflare:workers";

/**
 * Baza na Cloudflareu ide preko Hyperdrivea: on drži otvorene veze blizu baze i uvijek ih šifrira.
 * Izravna šifrirana veza na Supabase odavde nije moguća (Cloudflare ne prihvaća njihov certifikat).
 */
export function databaseUrl(): string | undefined {
  return (env as unknown as { HYPERDRIVE?: { connectionString: string } }).HYPERDRIVE?.connectionString;
}
