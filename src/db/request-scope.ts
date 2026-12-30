import { AsyncLocalStorage } from "node:async_hooks";
import type { Db } from "./index";

/**
 * Cloudflare Workers ne dopušta da veza s bazom otvorena u jednom zahtjevu posluži drugom.
 * worker/index.ts zato svaki zahtjev pokreće u vlastitom prostoru, a getDb() u njemu otvara
 * vezu koja živi koliko i zahtjev. Izvan Cloudflarea prostora nema i veza je zajednička.
 */
export type DbScope = { promise?: Promise<Db> };

const KEY = "__visendaDbScope";
const store = globalThis as unknown as { [KEY]?: AsyncLocalStorage<DbScope> };
// Jedan primjerak i kad se ovaj modul u izdanju nađe dvaput (RSC i SSR dio).
const scope = (store[KEY] ??= new AsyncLocalStorage<DbScope>());

export const runWithDbScope = <T>(fn: () => T): T => scope.run({}, fn);
export const currentDbScope = (): DbScope | undefined => scope.getStore();
