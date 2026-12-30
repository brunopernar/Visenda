/**
 * Prazna zamjena za ugrađenu bazu (PGlite) u izdanju za Cloudflare. Ondje se uvijek koristi pravi
 * Postgres, a PGlite bi izdanje povećao za nekoliko megabajta.
 */
function nema(): never {
  throw new Error("Ugrađena baza (PGlite) ne postoji na Cloudflareu. Postavi DATABASE_URL.");
}
export const PGlite = class {
  constructor() {
    nema();
  }
};
export const drizzle = nema;
export const migrate = nema;
