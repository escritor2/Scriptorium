"use client";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

type Comentario = { id: string; texto: string; criado_em: string; usuario_id: string; nome?: string | null };

export default function ComentariosCapitulo({ capituloId }: { capituloId: string }) {
  const [comentarios, setComentarios] = useState<Comentario[]>([]);
  const [texto, setTexto] = useState("");
  const [logado, setLogado] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function carregar() {
    const sb = supabaseBrowser();
    const { data } = await sb
      .from("comentarios")
      .select("id, texto, criado_em, usuario_id, perfis_autor(nome)")
      .eq("capitulo_id", capituloId)
      .order("criado_em", { ascending: true });
    const lista = (data ?? []).map((c: any) => ({
      id: c.id, texto: c.texto, criado_em: c.criado_em, usuario_id: c.usuario_id,
      nome: c.perfis_autor?.nome ?? null,
    }));
    setComentarios(lista);
  }

  useEffect(() => {
    const sb = supabaseBrowser();
    sb.auth.getSession().then(({ data }) => setLogado(!!data.session));
    carregar();
  }, [capituloId]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!texto.trim()) return;
    setEnviando(true);
    const sb = supabaseBrowser();
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { setEnviando(false); return; }
    await sb.from("comentarios").insert({ capitulo_id: capituloId, usuario_id: session.user.id, texto: texto.trim() });
    setTexto("");
    await carregar();
    setEnviando(false);
  }

  return (
    <section className="mt-12">
      <h2 className="font-title mb-4 text-xl tracking-[0.25em] text-[#e6c98a]">COMENTÁRIOS</h2>
      {comentarios.length === 0 ? (
        <p className="text-[#c9a86a]/70">Nenhum comentário ainda. Seja o primeiro!</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {comentarios.map((c) => (
            <li key={c.id} className="rounded border border-[#c9a86a]/30 bg-[#141b2e]/70 p-4">
              <p className="text-xs text-[#c9a86a]/70">{c.nome ?? "Leitor"} · {new Date(c.criado_em).toLocaleDateString("pt-BR")}</p>
              <p className="mt-2 text-[#e8e3d8]/90">{c.texto}</p>
            </li>
          ))}
        </ul>
      )}
      {logado ? (
        <form onSubmit={enviar} className="mt-6 flex flex-col gap-3">
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={3}
            placeholder="Escreva seu comentário..."
            className="rounded border border-[#c9a86a]/40 bg-[#0d1428]/80 p-3 text-[#e8e3d8]"
          />
          <button type="submit" disabled={enviando} className="placa self-start">
            {enviando ? "ENVIANDO..." : "COMENTAR"}
          </button>
        </form>
      ) : (
        <p className="mt-6 text-sm text-[#c9a86a]/70">
          <a href="/autor/login" className="underline hover:text-[#e6c98a]">Entre</a> para comentar.
        </p>
      )}
    </section>
  );
}