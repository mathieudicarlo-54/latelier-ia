export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://latelier-ia.vercel.app"
).replace(/\/+$/, "");

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
