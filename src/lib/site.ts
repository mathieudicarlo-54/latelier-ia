const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");

export const SITE_URL =
  !configuredUrl || configuredUrl === "https://latelier-ia.vercel.app"
    ? "https://www.songevia.com"
    : configuredUrl;

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
