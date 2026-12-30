/** Adresa s "www." vodi na glavnu (APP_URL), da prijava i kolačići uvijek budu na istoj domeni. */
export function canonicalRedirect(requestUrl: string, appUrl: string | undefined): string | null {
  if (!appUrl) return null;
  const url = new URL(requestUrl);
  const main = new URL(appUrl);
  if (url.hostname !== `www.${main.hostname}`) return null;
  return `${main.origin}${url.pathname}${url.search}`;
}
