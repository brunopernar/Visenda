import handler from "vinext/server/fetch-handler";
import { runWithDbScope } from "../src/db/request-scope";
import { canonicalRedirect } from "../src/cloudflare/canonical";
import { finishStuckMessages } from "../src/lib/pipeline";

type Ctx = { waitUntil(p: Promise<unknown>): void; passThroughOnException(): void };
type Fetch = (request: Request, env: unknown, ctx: Ctx) => Promise<Response> | Response;

/** Ulaz u aplikaciju na Cloudflare Workersu. */
const worker = {
  fetch(request: Request, env: unknown, ctx: Ctx) {
    const target = canonicalRedirect(request.url, process.env.APP_URL);
    // 308 čuva metodu i tijelo zahtjeva, pa ni webhook poslan na www ne propada.
    if (target) return Response.redirect(target, 308);
    return runWithDbScope(() => (handler as unknown as { fetch: Fetch }).fetch(request, env, ctx));
  },
  /**
   * Svakih 5 minuta: dovrši mailove čija je obrada prekinuta. Upit usput drži budnom besplatnu
   * Supabase bazu, koja se inače pauzira nakon 7 dana bez prometa.
   */
  async scheduled() {
    const n = await runWithDbScope(() => finishStuckMessages());
    if (n) console.log(`Dovršena obrada prekinutih mailova: ${n}`);
  },
};

export default worker;
