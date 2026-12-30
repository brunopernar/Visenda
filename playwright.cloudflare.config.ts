import base from "./playwright.config";

/**
 * Isti testovi u pregledniku, ali na izdanju za Cloudflare: aplikacija radi u workerdu (okruženju
 * Cloudflare Workersa) s pravim Postgresom. Pokreni: pnpm test:e2e:cf
 *
 * Treba praznu lokalnu bazu. Zadana adresa je ispod, a druga se zadaje s E2E_DATABASE_URL. Baza se
 * prije testova briše, pa e2e/clean.mjs prihvaća samo lokalnu adresu.
 */
const DATABASE_URL = process.env.E2E_DATABASE_URL ?? "postgres://postgres:postgres@127.0.0.1:5432/visenda_e2e";
const PORT = 3210;
// Testovi provjeravaju da aplikacija stvarno radi u Cloudflareovu okruženju.
process.env.E2E_CLOUDFLARE = "1";
const [oidc, app] = base.webServer as Extract<typeof base.webServer, unknown[]>;

const config: typeof base = {
  ...base,
  webServer: [
    oidc,
    {
      ...app,
      command: `node e2e/clean.mjs && pnpm db:migrate && pnpm build:cf && pnpm start:cf --port ${PORT} --strictPort`,
      env: { ...app.env, DATABASE_URL, VISENDA_E2E: "1", APP_URL: `http://localhost:${PORT}` },
    },
  ],
};

export default config;
