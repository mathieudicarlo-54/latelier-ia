"use client";
import { useState, useEffect } from "react";
import { getSupabaseClient } from "@/lib/supabase";
import type { Project } from "@/lib/types";

type Row = {kind:string;label:string;n:number};
type Report = {today:number|null;rows:Row[]};

export default function AudiencePanel({projects}:{projects:Project[]}) {
  const [days, period] = useState(1);
  const [revision, refresh] = useState(0);
  const [data, set] = useState<Report|null>();
  useEffect(() => {
    let active = true;
    set(undefined);
    async function read() {
      const client = getSupabaseClient();
      if (!client) throw Error();
      const {data,error} = await client.rpc("admin_audience",{p_days:days});
      if (active) set(error ? null : data);
    }
    read().catch(()=>{if(active) set(null)});
    return () => {active=false};
  },[days,revision]);
  const rows = data?.rows || [];
  const sum = (kind:string) => rows.filter(r=>r.kind===kind).reduce((a,r)=>a+r.n,0);
  return <section className="mb-6 rounded-3xl border border-violet-400/25 bg-white p-5 text-slate-900 dark:bg-slate-900 dark:text-white">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="font-display text-xl font-bold">Audience</h2>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <select className="rounded-xl bg-slate-100 p-2 dark:bg-slate-800" aria-label="Période" value={days} onChange={e=>period(Number(e.target.value))}>
          <option value="1">Aujourd’hui</option><option value="7">7 derniers jours</option><option value="30">30 derniers jours</option>
        </select>
        <button type="button" className="rounded-xl bg-violet-600 px-3 py-2 text-white" onClick={()=>refresh(v=>v+1)}>Actualiser</button>
      </div>
    </div>
    <div aria-live="polite">
    {!data ? <p className="mt-4 text-sm">{data===null ? "Statistiques indisponibles. Essaie d’actualiser." : "Chargement…"}</p> : <>
      <div className="my-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {Object.entries({"Visiteurs estimés du jour":data.today ?? (days===1 && !sum("source") ? 0 : "—"),"Arrivées":sum("source"),"Depuis TikTok":rows.find(r=>r.kind==="source" && r.label==="TikTok")?.n || 0,"Fiches ouvertes":sum("creation")}).map(([label,n])=>
          <div className="rounded-2xl bg-violet-500/10 p-3" key={label}><strong className="block text-2xl">{n}</strong><span className="text-xs">{label}</span></div>)}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        {["source","creation"].map(kind=>{
          const list=rows.filter(r=>r.kind===kind).slice(0,8);
          return <div key={kind} className="min-w-0"><h3 className="mb-2 font-semibold">{kind==="source"?"Provenance":"Créations les plus vues"}</h3>
            {!list.length && <p className="text-sm opacity-75">Aucune donnée sur cette période.</p>}
            {list.map(r=><div key={r.label} className="mb-2 text-sm">
              <div className="flex justify-between gap-3"><span className="truncate">{kind==="source"?r.label:projects.find(p=>p.slug===r.label)?.title || r.label}</span><b>{r.n}</b></div>
              <div className="mt-1 h-1 rounded bg-violet-400/15"><div className="h-full rounded bg-gradient-to-r from-violet-500 to-blue-500" style={{width:100*r.n/list[0].n+"%"}}/></div>
            </div>)}
          </div>;
        })}
      </div>
      <p className="mt-3 text-xs opacity-75">Heure de Paris. Les visiteurs sont estimés pour aujourd’hui uniquement, par réseau. Les arrivées et les ouvertures de fiches, galerie comprise, peuvent compter plusieurs fois la même personne. Les liens sans provenance connue sont classés en accès direct.</p>
    </>}
    </div>
  </section>;
}
