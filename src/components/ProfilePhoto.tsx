"use client";

import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase";

export function usePhoto(id?: string | null) {
  const [record, setRecord] = useState<{id: string; jpeg: string | null}>();
  useEffect(() => {
    const db = getSupabaseClient();
    if (!db || !id) return;
    let active = true;
    db.from("profile_photos").select("jpeg").eq("user_id", id).maybeSingle()
      .then(({data, error}) => {
        if (active && !error) setRecord({id, jpeg: data?.jpeg ?? null});
      });
    return () => { active = false; };
  }, [id]);
  return {
    jpeg: record && record.id === id ? record.jpeg : undefined,
    saved: (jpeg: string | null) => { if (id) setRecord({id, jpeg}); }
  };
}

export function Photo({jpeg, name}: {jpeg?: string | null; name: string}) {
  return jpeg ? <img alt="" className="h-full w-full rounded-full object-cover" src={"data:image/jpeg;base64," + jpeg} />
    : <>{name.slice(0, 1).toUpperCase()}</>;
}

export function CreatorPhoto({id, name}: {id?: string | null; name: string}) {
  const {jpeg} = usePhoto(id);
  return <Photo name={name} jpeg={jpeg} />;
}

async function crop(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const w = image.naturalWidth, h = image.naturalHeight, side = Math.min(w,h);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#13112b";
    ctx.fillRect(0,0,256,256);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image,(w-side)/2,(h-side)/2,side,side,0,0,256,256);
    return canvas.toDataURL("image/jpeg",.85).split(",")[1];
  } finally { URL.revokeObjectURL(url); }
}

export type PhotoProps = {
  userId: string; name: string; jpeg?: string | null;
  saved: (jpeg: string | null) => void;
};

export function PhotoEditor({userId,name,jpeg,saved,busy,setBusy}: PhotoProps & {
  busy: boolean; setBusy: (value: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [draft,setDraft] = useState<string | null>();
  const [message,setMessage] = useState("");
  const pick = async (file: File) => {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 10*1024*1024) {
      setMessage("Choisis un fichier JPG, PNG ou WebP de 10 Mo maximum.");
      return;
    }
    setBusy(true);
    setMessage("");
    try { setDraft(await crop(file)); }
    catch { setMessage("Image illisible. Essaie une autre photo."); }
    finally { setBusy(false); }
  };
  const save = async () => {
    const db = getSupabaseClient();
    if (!db || draft === undefined) return;
    setBusy(true);
    try {
      const result = draft
        ? await db.from("profile_photos").upsert({user_id:userId, jpeg:draft}).select("user_id").single()
        : await db.from("profile_photos").delete().eq("user_id",userId).select("user_id").single();
      if (result.error) throw result.error;
      saved(draft);
      setMessage(draft ? "Photo enregistrée." : "Photo retirée.");
      setDraft(undefined);
    } catch { setMessage("Modification impossible. Vérifie ta connexion et réessaie."); }
    finally { setBusy(false); }
  };
  return <section aria-label="Photo de profil" className="rounded-2xl border border-violet-400/25 bg-violet-400/5 p-4 text-sm">
    <div className="flex items-center gap-4">
      <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-blue-500 text-2xl font-bold text-white">
        <Photo jpeg={draft === undefined ? jpeg : draft} name={name}/>
      </span>
      <div>
        <input hidden ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{
          const file=e.target.files?.[0]; e.target.value=""; if(file) void pick(file);
        }}/>
        <button type="button" disabled={busy} onClick={()=>input.current?.click()} className="flex items-center gap-2 py-2 text-left font-semibold text-violet-700 dark:text-violet-300">
          <Camera className="h-4 w-4 shrink-0"/>{jpeg ? "Changer la photo" : "Ajouter une photo"}
        </button>
        {jpeg && draft === undefined && <button type="button" disabled={busy} onClick={()=>{setDraft(null);setMessage("")}} className="py-2 text-xs underline">Retirer la photo</button>}
      </div>
    </div>
    <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">Visible sur ton profil public. JPG, PNG ou WebP, 10 Mo maximum.</p>
    {draft !== undefined && <div className="mt-3 flex flex-wrap gap-3">
      <button type="button" disabled={busy} onClick={save} className="rounded-xl bg-violet-600 px-4 py-2 font-semibold text-white disabled:opacity-50">{draft ? "Enregistrer" : "Confirmer le retrait"}</button>
      <button type="button" disabled={busy} onClick={()=>{setDraft(undefined);setMessage("")}}>Annuler</button>
    </div>}
    <div role="status" className="text-xs">{message}</div>
  </section>;
}
