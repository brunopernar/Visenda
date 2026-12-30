import { describe, expect, it } from "vitest";
import { canonicalRedirect } from "@/cloudflare/canonical";
import { hyperdriveOrigins } from "@/cloudflare/origin";
import { runWithDbScope, currentDbScope } from "@/db/request-scope";
import { clientIp } from "@/lib/platform";

describe("Cloudflare", () => {
  it("IP posjetitelja: zaglavlja koja može poslati sam posjetitelj se ne uvažavaju", () => {
    const h = new Headers({ "x-forwarded-for": "6.6.6.6", "x-nf-client-connection-ip": "7.7.7.7", "cf-connecting-ip": "1.2.3.4" });
    expect(clientIp(h, true)).toBe("1.2.3.4");
    expect(clientIp(new Headers({ "x-forwarded-for": "6.6.6.6" }), true)).toBe("lokalno");
    expect(clientIp(h, false)).toBe("7.7.7.7");
    expect(clientIp(new Headers({ "x-forwarded-for": "6.6.6.6, 10.0.0.1" }), false)).toBe("6.6.6.6");
  });

  it("Supabase pooler se za Hyperdrive pretvara u izravnu vezu, a lozinka se dekodira", () => {
    const base = { scheme: "postgres", port: 5432, database: "postgres", password: "loz@inka" };
    expect(hyperdriveOrigins("postgresql://postgres.abcdefgh:loz%40inka@aws-1-eu-central-1.pooler.supabase.com:6543/postgres")).toEqual([
      { ...base, host: "db.abcdefgh.supabase.co", user: "postgres" },
      { ...base, host: "aws-1-eu-central-1.pooler.supabase.com", user: "postgres.abcdefgh" },
    ]);
    expect(hyperdriveOrigins("postgres://ana:x@baza.example.com/app")).toMatchObject([{ host: "baza.example.com", port: 5432, user: "ana", database: "app" }]);
  });

  it("www vodi na glavnu adresu, a druge adrese ostaju", () => {
    expect(canonicalRedirect("https://www.visenda.eu/z/fsb?grad=zagreb", "https://visenda.eu")).toBe("https://visenda.eu/z/fsb?grad=zagreb");
    expect(canonicalRedirect("https://visenda.eu/", "https://visenda.eu")).toBeNull();
    expect(canonicalRedirect("https://visenda.racun.workers.dev/", "https://visenda.eu")).toBeNull();
    expect(canonicalRedirect("https://www.visenda.eu/", undefined)).toBeNull();
  });

  it("svaki zahtjev ima svoj prostor za vezu s bazom", async () => {
    expect(currentDbScope()).toBeUndefined();
    const [a, b] = await Promise.all([1, 2].map(() => runWithDbScope(async () => {
      await new Promise((r) => setTimeout(r, 5));
      return currentDbScope();
    })));
    expect(a).toBeDefined();
    expect(a).not.toBe(b);
  });
});
