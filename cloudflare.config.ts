import { readFileSync } from "node:fs";
import { bindings, defineConfig, defineWorker, triggers } from "cf/config";
import { OPTIONAL_SECRETS, REQUIRED_SECRETS } from "./src/cloudflare/secrets.ts";

/**
 * Postavke Cloudflare Workera. Tajne vrijednosti nisu ovdje: šalje ih `pnpm cf:objavi` iz .env.local,
 * a kasnije se mijenjaju u sučelju (Workers & Pages → visenda → Settings → Variables and Secrets).
 */
const test = process.env.VISENDA_E2E === "1";

/** Neobavezne tajne prijavljuju se samo kad se šalju; one već spremljene na Workeru ostaju. */
const sending = (process.env.VISENDA_TAJNE ?? "").split(",");
const secrets = Object.fromEntries([...REQUIRED_SECRETS, ...OPTIONAL_SECRETS.filter((n) => sending.includes(n))].map((n) => [n, bindings.secret()]));

/** Automatski testovi: sve vrijednosti dolaze iz okruženja testa, nikad iz .env.local. */
const TEST_ONLY = ["APP_URL", "OIDC_TEST_ISSUER", "RATE_LIMIT_MULTIPLIER"];
const testValues = () => Object.fromEntries([...REQUIRED_SECRETS, ...OPTIONAL_SECRETS, ...TEST_ONLY].map((n) => [n, bindings.text(process.env[n] ?? "")]));

/** Oznaka veze s bazom. Nije tajna; upisuje je `pnpm cf:objavi` pri prvoj objavi. */
const hyperdriveId = (JSON.parse(readFileSync(new URL("./cloudflare.hyperdrive.json", import.meta.url), "utf8")) as { id: string }).id;

export default defineConfig({
  worker: defineWorker({
    name: "visenda",
    entrypoint: "./worker/index.ts",
    compatibilityDate: "2026-12-17",
    // Uz bazu (Supabase, Frankfurt): upiti traju milisekunde, bez obzira na to gdje je posjetitelj.
    placement: { region: "aws:eu-central-1" },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    triggers: [triggers.scheduled({ schedule: "*/5 * * * *" })],
    observability: { enabled: true, redactQueryString: true },
    workersDev: true,
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
      HYPERDRIVE: bindings.hyperdrive({
        id: hyperdriveId || "nije-postavljeno",
        dev: test ? { connectionString: process.env.DATABASE_URL } : undefined,
      }),
      ...(test ? testValues() : { APP_URL: bindings.text("https://visenda.eu"), ...secrets }),
    },
  }),
});
