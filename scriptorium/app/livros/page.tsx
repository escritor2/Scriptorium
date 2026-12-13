import { supabase } from "@/lib/supabase";
import BookCard from "@/components/BookCard";
import Filtros from "@/components/Filtros";
import { buscarLivros } from "@/lib/livros";

export const dynamic = "force-dynamic";

type Busca = { busca?: string; genero?: string; status?: string; tag?: string; ordem?: string };

export default async function Livros({ searchParams }: { searchParams: Promise<Busca> }) {
  const sp = await searchParams;

  const [livros, { data: todos }] = await Promise.all([
    buscarLivros(sp),
    supabase.from("livros").select("genero"),
  ]);
  const generos = Array.from(
    new Set((todos ?? []).map((t) => t.genero).filter((g): g is string => Boolean(g)))
  ).sort();

  return (
    <section className="mx-auto max-w-6xl px-6 py-16">
      <h1 className="font-title mb-12 text-center text-3xl tracking-[0.35em] text-[#e6c98a] drop-shadow-[0_0_20px_rgba(201,168,106,0.3)]">BIBLIOTECA</h1>
      <div className="grid gap-10 lg:grid-cols-[260px_1fr]">
        {/* key: remonta o formulário quando a URL muda (ex: clicar numa tag) */}
        <Filtros key={JSON.stringify(sp)} generos={generos} inicial={sp} />
        <div>
          {sp.tag && (
            <p className="mb-4 text-sm text-[#c9a86a]">
              Tag: <span className="text-[#e6c98a]">#{sp.tag}</span>
            </p>
          )}
          {livros.length === 0 ? (
            <p className="text-[#c9a86a]/70">Nenhum livro encontrado.</p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-3 xl:grid-cols-4">
              {livros.map((livro) => (
                <BookCard key={livro.id} livro={livro} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
