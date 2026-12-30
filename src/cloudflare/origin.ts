export type Origin = { scheme: "postgres"; host: string; port: number; database: string; user: string; password: string };

/**
 * Podaci za Hyperdrive iz DATABASE_URL, redom kojim ih treba pokušati. Umjesto Supabaseova poolera prvo
 * se koristi izravna veza na bazu, kako preporučuje Cloudflare: Hyperdrive sam dijeli veze, pa mu drugi
 * pooler ne treba. Pričuva je pooler u načinu "session" (vrata 5432).
 */
export function hyperdriveOrigins(databaseUrl: string): Origin[] {
  const u = new URL(databaseUrl);
  const origin: Origin = {
    scheme: "postgres",
    host: u.hostname,
    port: Number(u.port || 5432),
    database: decodeURIComponent(u.pathname.slice(1)) || "postgres",
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
  };
  const ref = /^postgres\.([a-z0-9]+)$/.exec(origin.user)?.[1];
  if (!ref || !u.hostname.endsWith(".pooler.supabase.com")) return [origin];
  return [
    { ...origin, host: `db.${ref}.supabase.co`, port: 5432, user: "postgres" },
    { ...origin, port: 5432 },
  ];
}
