// Prije svakog pokretanja e2e testova briše testnu bazu, da testovi uvijek kreću od praznog sustava.
import { rmSync } from "node:fs";

const url = process.env.DATABASE_URL;
if (url) {
  // Izdanje za Cloudflare testira se s Postgresom. Briše se samo lokalna baza čije ime završava na _e2e.
  const { hostname, pathname } = new URL(url);
  if (!["127.0.0.1", "localhost"].includes(hostname) || !pathname.endsWith("_e2e")) {
    console.error("Testna baza mora biti lokalna i imati ime koje završava na _e2e. Ništa nije obrisano.");
    process.exit(1);
  }
  const { default: postgres } = await import("postgres");
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  await sql.unsafe("drop schema public cascade; create schema public; drop schema if exists drizzle cascade");
  await sql.end();
} else {
  rmSync(new URL("../.data/e2e", import.meta.url), { recursive: true, force: true });
}
