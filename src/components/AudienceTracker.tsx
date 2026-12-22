"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

function originGroup() {
  const names = ["TikTok","Google","Bing","Instagram","Facebook","YouTube"];
  const tag = new URLSearchParams(location.search).get("utm_source")?.toLowerCase();
  if (tag) return names.find(n => n.toLowerCase() === tag) || "Autres";
  const host = document.referrer ? new URL(document.referrer).hostname : "";
  if (host === location.hostname) return null;
  if (!host) return "Direct ou inconnu";
  return names.find(n => host.split(".").includes(n.toLowerCase())) || "Autres";
}

function count(source: string | null, slug: string | null) {
  if ((!source && !slug) || location.hostname !== "www.songevia.com" || navigator.doNotTrack === "1") return;
  void fetch("/api/audience", { method:"POST", headers:{"Content-Type":"application/json"},
    body:JSON.stringify({source,slug}), credentials:"omit", referrerPolicy:"origin", keepalive:true }).catch(() => {});
}

let first = true;
export default function AudienceTracker() {
  const path = usePathname();
  useEffect(() => {
    const record = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", record);
      const source = first ? originGroup() : null;
      first = false;
      count(source, path?.match(/^\/creation\/([^/]+)\/?$/)?.[1] || null);
    };
    document.addEventListener("visibilitychange", record);
    record();
    return () => document.removeEventListener("visibilitychange", record);
  }, [path]);
  return null;
}

export function useModalView(slug: string) {
  useEffect(() => {
    const timer = setTimeout(() => count(null,slug), 250);
    return () => clearTimeout(timer);
  }, [slug]);
}
