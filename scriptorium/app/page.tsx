import Link from "next/link";
import BookCard from "@/components/BookCard";
import { buscarLivros, destaques } from "@/lib/livros";
import type { LivroPublico } from "@/lib/types";

export const dynamic = "force-dynamic";

function Vitrine({ titulo, livros, verMais }: { titulo: string; livros: LivroPublico[]; verMais?: string }) {
  if (livros.length === 0) return null;
  return (
    <section className="mx-auto max-w-6xl px-6 pb-20">
      <div className="mb-8 flex items-end justify-between gap-4">
        <h2 className="font-title text-2xl tracking-[0.25em] text-[#e6c98a]">{titulo}</h2>
        {verMais && (
          <Link href={verMais} className="font-title text-xs tracking-[0.2em] text-[#c9a86a] hover:text-[#e6c98a]">
            VER TODOS →
          </Link>
        )}
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {livros.map((livro) => (
          <BookCard key={livro.id} livro={livro} />
        ))}
      </div>
    </section>
  );
}

export default async function Home() {
  const [emDestaque, emAlta, novos] = await Promise.all([
    destaques(4),
    buscarLivros({ ordem: "populares", limite: 4 }),
    buscarLivros({ ordem: "recentes", limite: 4 }),
  ]);
  const vazio = emDestaque.length === 0;

  return (
    <>
<section className="mx-auto max-w-6xl px-6 pt-24 pb-14 text-center">
        <p className="font-title text-xs tracking-[0.6em] text-[#c9a86a]/80">✦ BEM-VINDO AO SALÃO DE ESCRITA ✦</p>
        <h1 className="font-title mt-8 text-6xl tracking-[0.35em] text-[#e6c98a] drop-shadow-[0_0_40px_rgba(201,168,106,0.45)] sm:text-7xl">
          SCRIPTORIUM
        </h1>
        <p className="mt-6 text-2xl italic text-[#c9a86a]/90">Seus Livros, Sua História</p>
        <div className="mx-auto mt-10 h-px w-80 bg-gradient-to-r from-transparent via-[#e6c98a] to-transparent" />
      </section>

      {vazio ? (
        <p className="pb-24 text-center text-[#c9a86a]/70">
          Nenhum livro inscrito ainda. Entre na Área do Autor para publicar o primeiro. ✒️
        </p>
      ) : (
        <>
          <Vitrine titulo="Destaques" livros={emDestaque} />
          {emAlta.some((l) => l.leituras_semana > 0) && (
            <Vitrine titulo="Em alta na semana" livros={emAlta} verMais="/livros?ordem=populares" />
          )}
          <Vitrine titulo="Novidades" livros={novos} verMais="/livros?ordem=recentes" />
        </>
      )}
    </>
  );
}
