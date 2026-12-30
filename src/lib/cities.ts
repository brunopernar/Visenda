/**
 * Gradovi za filter "Grad". Grad se sprema u nominativu ("Zagreb", "Slavonski Brod"), a u
 * adresi stranice je u obliku slova bez dijakritika ("zagreb", "slavonski-brod").
 *
 * AI uz svaki događaj vraća grad; ako ga ne vrati, grad se traži u mjestu održavanja prema
 * popisu ispod (s padežnim oblicima: "u Zagrebu", "Rijeci", "Slavonskom Brodu"). Ako ni to ne
 * uspije, vrijedi zadani grad zajednice (npr. FSB → Zagreb), osim za događaj koji je samo online.
 */

/** Oznaka u adresi za događaje koji su samo online. */
export const ONLINE = "online";

type CityDef = { name: string; forms: string[] };

/** Hrvatski gradovi (i nekoliko većih mjesta) s oblicima u kojima se javljaju u mailovima. */
export const CITIES: CityDef[] = [
  { name: "Zagreb", forms: ["zagreb", "zagrebu", "zagreba"] },
  { name: "Split", forms: ["split", "splitu", "splita"] },
  { name: "Rijeka", forms: ["rijeka", "rijeci", "rijeke", "rijeku"] },
  { name: "Osijek", forms: ["osijek", "osijeku", "osijeka"] },
  { name: "Zadar", forms: ["zadar", "zadru", "zadra"] },
  { name: "Pula", forms: ["pula", "puli", "pule", "pulu"] },
  { name: "Slavonski Brod", forms: ["slavonski brod", "slavonskom brodu", "slavonskog broda"] },
  { name: "Karlovac", forms: ["karlovac", "karlovcu", "karlovca"] },
  { name: "Varaždin", forms: ["varazdin", "varazdinu", "varazdina"] },
  { name: "Šibenik", forms: ["sibenik", "sibeniku", "sibenika"] },
  { name: "Sisak", forms: ["sisak", "sisku", "siska"] },
  { name: "Velika Gorica", forms: ["velika gorica", "velikoj gorici", "velike gorice"] },
  { name: "Dubrovnik", forms: ["dubrovnik", "dubrovniku", "dubrovnika"] },
  { name: "Bjelovar", forms: ["bjelovar", "bjelovaru", "bjelovara"] },
  { name: "Vinkovci", forms: ["vinkovci", "vinkovcima", "vinkovaca"] },
  { name: "Vukovar", forms: ["vukovar", "vukovaru", "vukovara"] },
  { name: "Koprivnica", forms: ["koprivnica", "koprivnici", "koprivnice"] },
  { name: "Čakovec", forms: ["cakovec", "cakovcu", "cakovca"] },
  { name: "Požega", forms: ["pozega", "pozegi", "pozege"] },
  { name: "Đakovo", forms: ["dakovo", "dakovu", "dakova", "djakovo", "djakovu"] },
  { name: "Samobor", forms: ["samobor", "samoboru", "samobora"] },
  { name: "Zaprešić", forms: ["zapresic", "zapresicu", "zapresica"] },
  { name: "Virovitica", forms: ["virovitica", "virovitici", "virovitice"] },
  { name: "Kutina", forms: ["kutina", "kutini", "kutine"] },
  { name: "Petrinja", forms: ["petrinja", "petrinji", "petrinje"] },
  { name: "Gospić", forms: ["gospic", "gospicu", "gospica"] },
  { name: "Krapina", forms: ["krapina", "krapini", "krapine"] },
  { name: "Knin", forms: ["knin", "kninu", "knina"] },
  { name: "Solin", forms: ["solin", "solinu", "solina"] },
  { name: "Kaštela", forms: ["kastela", "kastelima"] },
  { name: "Trogir", forms: ["trogir", "trogiru", "trogira"] },
  { name: "Makarska", forms: ["makarska", "makarskoj", "makarske"] },
  { name: "Poreč", forms: ["porec", "porecu", "poreca"] },
  { name: "Rovinj", forms: ["rovinj", "rovinju", "rovinja"] },
  { name: "Opatija", forms: ["opatija", "opatiji", "opatije"] },
  { name: "Popovača", forms: ["popovaca", "popovaci", "popovace"] },
];

/** Mala slova bez dijakritika (đ → d), za usporedbu. */
export function fold(s: string): string {
  return s
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Oblik grada za adresu stranice: "Slavonski Brod" → "slavonski-brod". */
export function citySlug(name: string): string {
  return fold(name)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const BY_FORM = new Map<string, string>();
for (const c of CITIES) for (const f of c.forms) BY_FORM.set(f, c.name);

/** Najdulji oblici prvi, da "slavonskom brodu" pobijedi kraće oblike unutar istog teksta. */
const FORM_RE = new RegExp(
  `(?:^|[^a-z0-9])(${[...BY_FORM.keys()].sort((a, b) => b.length - a.length).map((f) => f.replace(/ /g, "\\s+")).join("|")})(?=$|[^a-z0-9])`,
);

/** Prvi poznati grad spomenut u tekstu (npr. mjestu održavanja), u nominativu; inače null. */
export function cityFromText(text: string | null | undefined): string | null {
  if (!text) return null;
  const m = FORM_RE.exec(fold(text));
  return m ? (BY_FORM.get(m[1].replace(/\s+/g, " ")) ?? null) : null;
}

const PHRASE_RE = new RegExp(
  `(?:^|[^a-z0-9])(?:u|na)\\s+(${[...BY_FORM.keys()].sort((a, b) => b.length - a.length).map((f) => f.replace(/ /g, "\\s+")).join("|")})(?=$|[^a-z0-9])`,
);

/**
 * Grad iz slobodnog teksta maila samo uz prijedlog ("u Splitu", "na Rijeci"), jer se neki
 * nazivi gradova pojavljuju i kao obične riječi ("rijeka", engleski "split").
 */
export function cityFromPhrase(text: string | null | undefined): string | null {
  if (!text) return null;
  const m = PHRASE_RE.exec(fold(text));
  return m ? (BY_FORM.get(m[1].replace(/\s+/g, " ")) ?? null) : null;
}

/**
 * Grad koji je vratio AI, sveden na jedan oblik: poznati grad (i u padežu) postaje nominativ,
 * nepoznato ime kratkog oblika ostaje kako je napisano (npr. "Ljubljana"), a "online",
 * "nepoznato" i slično postaju null.
 */
export function normalizeCity(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const s = raw.replace(/\s+/g, " ").trim();
  if (!s) return null;
  const folded = fold(s);
  if (/^(online|on-line|virtualno|nepoznat[oa]?|null|n\/a|-|hrvatska|croatia)$/.test(folded)) return null;
  const known = BY_FORM.get(folded) ?? cityFromText(s);
  if (known) return known;
  // Ime grada: slova, razmaci i crtice, do 40 znakova, bez brojeva i adrese.
  if (!/^[\p{L}][\p{L} .'-]{0,39}$/u.test(s)) return null;
  return s
    .split(" ")
    .map((w) => (w.length > 2 || w === s ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(" ");
}

/** Je li događaj samo online (ima poveznicu, a nema mjesto održavanja). */
export function isOnlineOnly(x: { location: string | null; onlineUrl: string | null }): boolean {
  return !!x.onlineUrl && !x.location;
}
