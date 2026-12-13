"use client";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

export default function AvaliacoesLivro({ livroId }: { livroId: string }) {
  const [lista, setLista] = useState<any[]>([]);
  const [logado, setLogado] = useState(false);
  const [estrelas, setEstrelas] = useState(5);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function carregar() {
    const sb = supabaseBrowser();
    const { data } = await sb.from("avaliacoes").select("id, estrelas, texto, criado_em, usuario_id, perfis_autor(nome)").eq("livro_id", livroId).order("criado_em", { ascending: false });
    setLista(data ?? []);
  }

  useEffect(() => {
    const sb = supabaseBrowser();
    sb.auth.getSession().then(({ data }) => setLogado(!!data.session));
    carregar();
  }, [livroId]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    const sb = supabaseBrowser();
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { setEnviando(false); return; }
    await sb.from("avaliacoes").upsert({ livro_id: livroId, usuario_id: session.user.id, estrelas, texto: texto.trim() || null }, { onConflict: "livro_id,usuario_id" });
    setTexto("");
    await carregar();
    setEnviando(false);
  }

  return (
    <section className="mt-12">
      <h2 className="font-title mb-4 text-xl tracking-[0.25em] text-[#e6c98a]">AVALIAÇÕES</h2>
      {lista.length === 0 ? <p className="text-[#c9a86a]/70">Nenhuma avaliação ainda.</p> : (
        <ul className="flex flex-col gap-4">
          {lista.map((a) => (
            <li key={a.id} className="rounded border border-[#c9a86a]/30 bg-[#141b2e]/70 p-4">
              <p className="text-xs text-[#c9a86a]/70">{a.perfis_autor?.nome ?? "Leitor"} · {"★".repeat(a.estrelas)}</p>
              {a.texto && <p className="mt-2 text-[#e8e3d8]/90">{a.texto}</p>}
            </li>
          ))}
        </ul>
      )}
      {logado ? (
        <form onSubmit={enviar} className="mt-6 flex flex-col gap-3">
          <div className="flex gap-1">
            {[1,2,3,4,5].map((n) => (
              <button type="button" key={n} onClick={() => setEstrelas(n)} className={n <= estrelas ? "text-[#e6c98a]" : "text-[#c9a86a]/40"}>★</button>
            ))}
          </div>
          <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={3} placeholder="Resenha (opcional)" className="rounded border border-[#c9a86a]/40 bg-[#0d1428]/80 p-3 text-[#e8e3d8]" />
          <button type="submit" disabled={enviando} className="placa self-start">{enviando ? "ENVIANDO..." : "AVALIAR"}</button>
        </form>
      ) : (
        <p className="mt-6 text-sm text-[#c9a86a]/70"><a href="/autor/login" className="underline hover:text-[#e6c98a]">Entre</a> para avaliar.</p>
      )}
    </section>
  );
}
