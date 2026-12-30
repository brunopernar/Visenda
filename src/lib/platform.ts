/**
 * Radi li ovaj kôd na Cloudflare Workersu. Prepoznaje se po samom okruženju, a ne po varijabli,
 * pa se ne može krivo postaviti.
 */
export function onCloudflare(): boolean {
  return typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";
}

/**
 * Izdanje složeno za automatske testove. Vrijednost se upisuje pri slaganju (vite.config.ts), pa je
 * varijabla na objavljenoj stranici ne može uključiti.
 */
export function isTestBuild(): boolean {
  return process.env.VISENDA_E2E === "1";
}

/**
 * IP adresa posjetitelja za ograničenja učestalosti. Na Cloudflareu vrijedi samo zaglavlje koje
 * postavlja Cloudflare; ostala može poslati i sam posjetitelj, pa bi njima zaobišao ograničenje.
 */
export function clientIp(headers: { get(name: string): string | null }, cloudflare = onCloudflare()): string {
  const value = cloudflare ? headers.get("cf-connecting-ip") : (headers.get("x-nf-client-connection-ip") ?? headers.get("x-forwarded-for"));
  return (value ?? "lokalno").split(",")[0].trim();
}
