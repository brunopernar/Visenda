/**
 * Objava na Cloudflare s ovog računala: pnpm cf:objavi
 *
 * Prije toga se jednom prijavi: pnpm cf auth login (račun na kojem je domena visenda.eu).
 * Skripta iz .env.local uzima tajne vrijednosti, primijeni migracije, pri prvoj objavi poveže bazu
 * (Hyperdrive), složi izdanje i objavi ga. Može se pokretati više puta.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { parseEnv } from "node:util";
import { OPTIONAL_SECRETS, REQUIRED_SECRETS } from "../src/cloudflare/secrets";
import { hyperdriveOrigins } from "../src/cloudflare/origin";

const root = process.cwd();
const HYPERDRIVE_FILE = path.join(root, "cloudflare.hyperdrive.json");
const SECRETS_FILE = path.join(root, ".cloudflare", "tajne.json");

function stop(message: string): never {
  console.error(`\n${message}\n`);
  process.exit(1);
}

/** Pokreće alat iz node_modules izravno Nodeom: isto radi na Windowsu, Macu i Linuxu. */
function tool(pkg: string, bin: string, args: string[], opts: { quiet?: boolean; env?: Record<string, string> } = {}) {
  const dir = path.dirname(createRequire(path.join(root, "package.json")).resolve(`${pkg}/package.json`));
  const r = spawnSync(process.execPath, [path.join(dir, bin), ...args], {
    cwd: root,
    env: { ...process.env, ...opts.env },
    encoding: "utf8",
    stdio: opts.quiet ? ["ignore", "pipe", "pipe"] : "inherit",
  });
  return { ok: r.status === 0, out: `${r.stdout ?? ""}`, err: `${r.stderr ?? ""}` };
}
const cf = (args: string[], opts?: Parameters<typeof tool>[3]) => tool("cf", "bin/cf", args, opts);

function readValues(): Record<string, string> {
  let text: string;
  try {
    text = readFileSync(path.join(root, ".env.local"), "utf8");
  } catch {
    stop("Nema datoteke .env.local. Skripta iz nje uzima tajne vrijednosti (vidi .env.example).");
  }
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(parseEnv(text))) if (v?.trim()) out[k] = v.trim();
  return out;
}

type HyperdriveRow = { id: string; name: string };

function hyperdrive(databaseUrl: string): string {
  const saved = (JSON.parse(readFileSync(HYPERDRIVE_FILE, "utf8")) as { id: string }).id;
  if (saved) return saved;

  const list = cf(["hyperdrive", "list", "--per-page", "100"], { quiet: true });
  if (!list.ok) stop(`Popis veza s bazom nije dohvaćen:\n${list.err || list.out}`);
  const parsed = JSON.parse(list.out) as HyperdriveRow[] | { result?: HyperdriveRow[] };
  const rows = Array.isArray(parsed) ? parsed : (parsed.result ?? []);
  let id = rows.find((r) => r.name === "visenda")?.id;
  if (!id) {
    const problems: string[] = [];
    for (const origin of hyperdriveOrigins(databaseUrl)) {
      console.log(`Povezujem bazu: ${origin.host}:${origin.port}`);
      // Predmemorija Hyperdrivea je isključena: objava se mora vidjeti čim se spremi.
      const body = { name: "visenda", origin, caching: { disabled: true }, mtls: { sslmode: "require" }, origin_connection_limit: 15 };
      const made = cf(["hyperdrive", "create", "--body", JSON.stringify(body)], { quiet: true });
      if (made.ok) {
        const row = JSON.parse(made.out) as HyperdriveRow & { result?: HyperdriveRow };
        id = row.id ?? row.result?.id;
        break;
      }
      problems.push(`${origin.host}: ${(made.err || made.out).trim()}`);
    }
    if (!id && problems.length) stop(`Veza s bazom (Hyperdrive) nije stvorena. Provjeri radi li projekt u Supabaseu (nije pauziran) i lozinku u DATABASE_URL.\n${problems.join("\n")}`);
  }
  if (!id) stop("Cloudflare nije vratio oznaku veze s bazom.");
  writeFileSync(HYPERDRIVE_FILE, `${JSON.stringify({ id }, null, 2)}\n`);
  return id;
}

async function main() {
  if (process.env.VISENDA_E2E) stop("Varijabla VISENDA_E2E je samo za testove. Ukloni je pa pokušaj ponovno.");
  const values = readValues();
  const missing = ["DATABASE_URL", ...REQUIRED_SECRETS].filter((n) => !values[n]);
  if (missing.length) stop(`U .env.local nedostaje: ${missing.join(", ")}. Vrijednosti prepiši iz Netlifyja ili s izvornih usluga.`);
  if (values.APP_SECRET.length < 32) stop("APP_SECRET u .env.local mora imati najmanje 32 znaka.");

  const who = cf(["auth", "whoami"], { quiet: true });
  if (!who.ok || /not logged in/i.test(who.out + who.err)) stop("Nisi prijavljen na Cloudflare. Pokreni: pnpm cf auth login");
  console.log(`Cloudflare račun:\n${who.out.trim()}\n`);
  if (!process.argv.includes("--da")) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const answer = await rl.question("Je li to račun na kojem je domena visenda.eu? (da/ne) ");
    rl.close();
    if (!/^d(a)?$/i.test(answer.trim())) stop("Prekinuto, ništa nije objavljeno. Drugi račun: pnpm cf auth logout, zatim pnpm cf auth login");
  }

  console.log("\n1/4 Migracije baze");
  const migrated = spawnSync(process.execPath, ["--import", "tsx", "scripts/migrate.ts"], { cwd: root, stdio: "inherit", env: { ...process.env, DATABASE_URL: values.DATABASE_URL } });
  if (migrated.status !== 0) stop("Migracije nisu prošle, objava je zaustavljena.");

  console.log("\n2/4 Veza s bazom (Hyperdrive)");
  console.log(`Oznaka: ${hyperdrive(values.DATABASE_URL)}`);

  const optional = OPTIONAL_SECRETS.filter((n) => values[n]);
  const env = { VISENDA_TAJNE: optional.join(",") };
  console.log("\n3/4 Slaganje izdanja");
  if (!tool("vite", "bin/vite.js", ["build"], { env }).ok) stop("Izdanje se nije složilo, ništa nije objavljeno.");

  console.log("\n4/4 Objava");
  mkdirSync(path.dirname(SECRETS_FILE), { recursive: true });
  let deployed = false;
  try {
    writeFileSync(SECRETS_FILE, JSON.stringify(Object.fromEntries([...REQUIRED_SECRETS, ...optional].map((n) => [n, values[n]]))), { mode: 0o600 });
    deployed = cf(["deploy", "--prebuilt", "--mode", "production", "--secrets-file", SECRETS_FILE], { env }).ok;
  } finally {
    // Prije izlaska iz skripte, i kad objava ne uspije: tajne ne ostaju u datoteci.
    rmSync(SECRETS_FILE, { force: true });
  }
  if (!deployed) stop("Objava nije uspjela. Poruka je iznad.");

  const unset = OPTIONAL_SECRETS.filter((n) => ["GOOGLE_CLIENT_ID", "FORWARDER_EMAILS", "ADMIN_EMAILS", "RESEND_FROM"].includes(n) && !values[n]);
  console.log("\nObjavljeno. Otvori adresu iznad i dodaj /api/health: treba pisati \"ok\":true i \"posluzitelj\":\"cloudflare\".");
  if (unset.length) console.log(`Nije postavljeno (stranica radi i bez toga): ${unset.join(", ")}.`);
  console.log("Dalje: DEPLOY.md, korak 4.3 (domena).");
}

main().catch((e) => stop(e instanceof Error ? e.message : String(e)));
