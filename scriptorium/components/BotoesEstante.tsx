"use client";
// Passo 6: adicionar à estante + favoritar na tela do livro.
// A tabela estante já existia (migração 0003); faltava a interface.
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

type EstadoEstante = { naEstante: boolean; favorito: boolean; status: string | null };

export default function BotoesEstante({ livroId }: { livroId: string }) {
  const [logado, setLogado] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [estado, setEstado] = useState<EstadoEstante>({
    naEstante: false,
    favorito: false,
    status: null,
  });

  useEffect(() => {
    const sb = supabaseBrowser();
    sb.auth.getSession().then(async ({ data }) => {
      if (!data.session) {
        setCarregando(false);
        return;
      }
      setLogado(true);
      const { data: linha } = await sb
        .from("estante")
        .select("status, favorito")
        .eq("usuario_id", data.session.user.id)
        .eq("livro_id", livroId)
        .maybeSingle();
      if (linha) {
        setEstado({ naEstante: true, favorito: Boolean(linha.favorito), status: linha.status });
      }
      setCarregando(false);
    });
  }, [livroId]);

  async function gravar(novo: EstadoEstante) {
    const sb = supabaseBrowser();
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return;
    setSalvando(true);
    const anterior = estado;
    setEstado(novo);
    const { error } = novo.naEstante
      ? await sb.from("estante").upsert(
          {
            usuario_id: session.user.id,
            livro_id: livroId,
            status: novo.status ?? "quero_ler",
            favorito: novo.favorito,
            atualizado_em: new Date().toISOString(),
          },
          { onConflict: "usuario_id,livro_id" }
        )
      : await sb
          .from("estante")
          .delete()
          .eq("usuario_id", session.user.id)
          .eq("livro_id", livroId);
    if (error) setEstado(anterior);
    setSalvando(false);
  }

  if (carregando) return null;
  if (!logado) {
    return (
      <p className="mt-4 text-sm text-[#c9a86a]/70">
        <a href="/autor/login" className="underline hover:text-[#e6c98a]">Entre</a>{" "}
        para adicionar à sua estante.
      </p>
    );
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={salvando}
        onClick={() =>
          gravar(
            estado.naEstante
              ? { naEstante: false, favorito: false, status: null }
              : { naEstante: true, favorito: estado.favorito, status: estado.status ?? "quero_ler" }
          )
        }
        className="placa"
      >
        {estado.naEstante ? "NA MINHA ESTANTE ✓" : "ADICIONAR À ESTANTE"}
      </button>
      <button
        type="button"
        disabled={salvando}
        aria-pressed={estado.favorito}
        onClick={() =>
          gravar({
            naEstante: true,
            favorito: !estado.favorito,
            status: estado.status ?? "quero_ler",
          })
        }
        className="placa placa-escura"
      >
        {estado.favorito ? "★ FAVORITO" : "☆ FAVORITAR"}
      </button>
      {estado.naEstante && (
        <select
          aria-label="Status de leitura"
          value={estado.status ?? "quero_ler"}
          disabled={salvando}
          onChange={(e) => gravar({ ...estado, status: e.target.value })}
          className="rounded border border-[#c9a86a]/40 bg-[#0b1020] px-3 py-2 text-sm text-[#e8e3d8] outline-none"
        >
          <option value="quero_ler">Quero ler</option>
          <option value="lendo">Lendo</option>
          <option value="concluido">Concluído</option>
        </select>
      )}
    </div>
  );
}
