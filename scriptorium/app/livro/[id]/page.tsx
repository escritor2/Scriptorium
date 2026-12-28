import { supabase } from "@/lib/supabase";
import Link from "next/link";
import BackButton from "@/components/BackButton";
import BotaoContinuar from "@/components/BotaoContinuar";
import BotoesEstante from "@/components/BotoesEstante";
import AvaliacoesLivro from "@/components/AvaliacoesLivro";
import { tempoLeitura } from "@/lib/livros";

export const dynamic = "force-dynamic";

export default async function PaginaLivro({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: livro } = await supabase.from("livros_publicos").select("*").eq("id", id).maybeSingle();
  if (!livro) return <p className="p-10 text-center text-[#c9a86a]">Livro não encontrado.</p>;

  const { data: capitulos } = await supabase
    .from("capitulos")
    .select("id, numero, titulo, palavras, publicado_em, status")
    .eq("livro_id", id)
    .eq("status", "publicado")
    .lte("publicado_em", new Date().toISOString())
    .order("numero");

  const caps = capitulos ?? [];

  return (
    <section className="mx-auto max-w-4xl px-6 py-16">
      <BackButton fallbackHref="/livros" />
      <div className="grid gap-10 sm:grid-cols-[240px_1fr]">
        {livro.capa_url ? (
          <img src={livro.capa_url} alt={"Capa de " + livro.titulo} className="w-full rounded border border-[#c9a86a]/40 object-cover" />
        ) : (
          <div className="flex aspect-[2/3] items-center justify-center rounded border border-[#c9a86a]/50 bg-gradient-to-br from-[#233052] to-[#0d1428] p-4">
            <span className="font-title text-center text-xl text-[#e6c98a]">{livro.titulo}</span>
          </div>
        )}
        <div>
          <p className="font-title text-[0.65rem] tracking-[0.3em] text-[#c9a86a]">{livro.genero ?? "SEM GÊNERO"}</p>
          <h1 className="font-title mt-2 text-4xl tracking-widest text-[#e6c98a] drop-shadow-[0_0_20px_rgba(201,168,106,0.3)]">{livro.titulo}</h1>
          {livro.autor_nome && (
            <p className="mt-2 text-sm text-[#c9a86a]/80">
              por <Link href={"/autor/" + livro.autor_id} className="underline hover:text-[#e6c98a]">{livro.autor_nome}</Link>
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-4 text-xs text-[#c9a86a]/70">
            <span>{livro.num_capitulos} capítulos</span>
            <span>{tempoLeitura(livro.palavras ?? 0)} de leitura</span>
            <span>{livro.total_leituras ?? 0} leituras</span>
            {livro.num_avaliacoes > 0 && (
              <span>★ {Number(livro.media_estrelas).toFixed(1)} ({livro.num_avaliacoes})</span>
            )}
            <span className={livro.status === "concluido" ? "text-emerald-400" : "text-[#c9a86a]"}>
              {livro.status === "concluido" ? "Concluído" : "Em andamento"}
            </span>
          </div>
          <p className="mt-6 text-lg leading-relaxed text-[#e8e3d8]/90">{livro.descricao}</p>
          {livro.sinopse && (
            <div className="mt-6">
              <h3 className="font-title text-sm tracking-[0.2em] text-[#e6c98a]">SINOPSE</h3>
              <p className="mt-2 whitespace-pre-line leading-relaxed text-[#e8e3d8]/85">{livro.sinopse}</p>
            </div>
          )}
          {Array.isArray(livro.tags) && livro.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {livro.tags.map((t: string) => (
                <Link key={t} href={"/livros?tag=" + encodeURIComponent(t)} className="rounded border border-[#c9a86a]/40 px-2 py-0.5 text-xs text-[#c9a86a] hover:border-[#e6c98a]">
                  #{t}
                </Link>
              ))}
            </div>
          )}
          <BotoesEstante livroId={id} />
          <BotaoContinuar livroId={id} numeros={caps.map((c) => c.numero as number)} />
        </div>
      </div>
      <div className="mt-14">
        <h2 className="font-title mb-6 text-xl tracking-[0.25em] text-[#e6c98a]">CAPÍTULOS</h2>
        {caps.length === 0 ? (
          <p className="text-[#c9a86a]/70">Nenhum capítulo publicado ainda.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {caps.map((cap) => (
              <li key={cap.id}>
                <Link href={"/livro/" + id + "/capitulo/" + cap.numero}
                  className="flex items-center justify-between rounded border border-[#c9a86a]/30 bg-[#141b2e]/70 px-5 py-3 text-[#e8e3d8] hover:border-[#e6c98a]">
                  <span>Capítulo {cap.numero} — {cap.titulo}</span>
                  <span className="text-xs text-[#c9a86a]/70">{tempoLeitura(cap.palavras ?? 0)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <AvaliacoesLivro livroId={id} />
    </section>
  );
}