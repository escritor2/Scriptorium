"use client";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

export default function SeguirAutor({ autorId }: { autorId: string }) {
  const [logado, setLogado] = useState(false);
  const [seguindo, setSeguindo] = useState(false);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    const sb = supabaseBrowser();
    sb.auth.getSession().then(async ({ data }) => {
      if (!data.session) { setCarregando(false); return; }
      setLogado(true);
      const { data: row } = await sb.from("seguidores").select("seguidor_id").eq("autor_id", autorId).eq("seguidor_id", data.session.user.id).maybeSingle();
      setSeguindo(!!row);
      setCarregando(false);
    });
  }, [autorId]);

  async function alternar() {
    const sb = supabaseBrowser();
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return;
    if (seguindo) {
      await sb.from("seguidores").delete().eq("autor_id", autorId).eq("seguidor_id", session.user.id);
      setSeguindo(false);
    } else {
      await sb.from("seguidores").insert({ autor_id: autorId, seguidor_id: session.user.id });
      setSeguindo(true);
    }
  }

  if (carregando) return null;
  if (!logado) return <a href="/autor/login" className="text-sm text-[#c9a86a] underline">Entre para seguir</a>;
  return (
    <button onClick={alternar} className="placa">
      {seguindo ? "DEIXAR DE SEGUIR" : "SEGUIR AUTOR"}
    </button>
  );
}