import path from "node:path";
import { defineConfig } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";

/**
 * Izdanje za Cloudflare Workers (pnpm build:cf). Lokalni razvoj (pnpm dev) i dalje koristi
 * Next.js s ugrađenom bazom i ovu datoteku ne čita.
 */
const src = path.resolve(import.meta.dirname, "src");
const nema = path.join(src, "cloudflare/nema.ts");

export default defineConfig({
  resolve: {
    alias: [
      // Ono što na Workersu ne postoji zamjenjuje se inačicom za Cloudflare.
      { find: /^@\/lib\/image$/, replacement: path.join(src, "cloudflare/image.ts") },
      { find: /^@\/db\/url$/, replacement: path.join(src, "cloudflare/db-url.ts") },
      { find: /^@electric-sql\/pglite$/, replacement: nema },
      { find: /^drizzle-orm\/pglite(\/migrator)?$/, replacement: nema },
    ],
  },
  // Oznaka testnog izdanja upisuje se u kôd, pa je varijabla na objavljenoj stranici ne može uključiti.
  define: { "process.env.VISENDA_E2E": JSON.stringify(process.env.VISENDA_E2E === "1" ? "1" : "") },
  plugins: [vinext(), cloudflare({ viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] } })],
});
