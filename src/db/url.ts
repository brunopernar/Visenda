/**
 * Adresa Postgres baze. U izdanju za Cloudflare ovu datoteku zamjenjuje src/cloudflare/db-url.ts,
 * koja adresu dobiva od Hyperdrivea.
 */
export function databaseUrl(): string | undefined {
  return process.env.DATABASE_URL || undefined;
}
