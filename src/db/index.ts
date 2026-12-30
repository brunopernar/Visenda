import path from "node:path";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";
import { isHosted } from "../lib/config";
import { databaseUrl } from "@/db/url";
import { currentDbScope } from "./request-scope";

const NO_DATABASE = "DATABASE_URL nije postavljen. Produkcija treba pravu Postgres bazu.";

/**
 * Jedna baza, dva pogona:
 *  - DATABASE_URL postavljen  → pravi Postgres (Supabase, Neon…), migracije: `pnpm db:migrate`
 *  - DATABASE_URL nije postavljen → PGlite (Postgres u procesu) u mapi .data/, bez ikakve instalacije
 */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

type Holder = { promise?: Promise<Db> };
const holder = globalThis as unknown as { __visendaDb?: Holder };
holder.__visendaDb ??= {};

const migrationsFolder = path.join(process.cwd(), "drizzle");

async function create(): Promise<Db> {
  const url = databaseUrl();
  if (url) {
    const { default: postgres } = await import("postgres");
    const { drizzle } = await import("drizzle-orm/postgres-js");
    // Postavke za Supabase transakcijski pooler (port 6543) na serverlessu:
    //  - prepare:false: pooler dijeli veze, pa pripremljeni upiti ne vrijede;
    //  - max_pipeline:1: pooler zna zapeti kad više upita stigne istom vezom prije odgovora
    //    (usporedni upiti tada čekaju red ili idu drugom vezom);
    //  - query_timeout: ako baza ipak zašuti, upit pada s jasnom greškom umjesto da stranica visi.
    const client = postgres(url, {
      prepare: false,
      max: Number(process.env.DATABASE_POOL ?? 3),
      max_pipeline: 1,
      query_timeout: 12,
      connect_timeout: 10,
      idle_timeout: 20,
    });
    return drizzle(client, { schema }) as unknown as Db;
  }
  // Na hostingu nema lokalne baze: jasna poruka umjesto nejasne greške pri stvaranju mape.
  if (isHosted()) throw new Error(NO_DATABASE);
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pglite");
  let client;
  if (dir === "memory") {
    client = new PGlite();
  } else {
    const fs = await import("node:fs/promises");
    try {
      await fs.mkdir(path.dirname(dir), { recursive: true });
    } catch (e) {
      // Datotečni sustav samo za čitanje (poslužiteljska funkcija bez oznake hostinga).
      throw new Error(`${NO_DATABASE} Lokalna baza se ne može stvoriti u ${path.dirname(dir)}.`, { cause: e });
    }
    client = new PGlite(dir);
  }
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder });
  return db as unknown as Db;
}

/** Koji pogon baze radi: pravi Postgres ili ugrađeni PGlite (razvoj i testovi). */
export function dbDriver(): "postgres" | "pglite" {
  return databaseUrl() ? "postgres" : "pglite";
}

export function getDb(): Promise<Db> {
  // Na Cloudflareu veza pripada zahtjevu, a drugdje cijelom procesu.
  const h: Holder = currentDbScope() ?? holder.__visendaDb!;
  h.promise ??= create().catch((e) => {
    h.promise = undefined;
    throw e;
  });
  return h.promise;
}

/** Samo za testove: svježa baza u memoriji. */
export async function resetDbForTests(): Promise<Db> {
  process.env.PGLITE_DIR = "memory";
  delete process.env.DATABASE_URL;
  holder.__visendaDb = {};
  return getDb();
}

export { schema };
