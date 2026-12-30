/**
 * Tajne vrijednosti koje aplikacija čita na Cloudflareu. DATABASE_URL nije među njima: baza ide preko
 * Hyperdrivea, pa lozinku baze aplikacija ondje ni ne vidi. Popis koriste cloudflare.config.ts
 * i scripts/cloudflare.ts.
 */
export const REQUIRED_SECRETS = [
  "APP_SECRET",
  "ADMIN_PASSWORD",
  "ANTHROPIC_API_KEY",
  "RESEND_API_KEY",
  "RESEND_WEBHOOK_SECRET",
  "INBOUND_ADDRESS",
  "ADMIN_EMAIL",
] as const;

export const OPTIONAL_SECRETS = [
  "FORWARDER_EMAILS",
  "ADMIN_EMAILS",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "RESEND_FROM",
  "INBOUND_SECRET",
  "GEMINI_API_KEY",
  "GEMINI_MODEL",
  "LLM_PROVIDER",
  "LLM_MODEL",
  "FEEDBACK_EMAILS",
] as const;
