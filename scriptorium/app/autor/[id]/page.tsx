import { supabase } from "@/lib/supabase";
import Link from "next/link";
import BackButton from "@/components/BackButton";
import BookCard from "@/components/BookCard";
import SeguirAutor from "@/components/SeguirAutor";
import { buscarLivros } from "@/lib/livros";

export const dynamic = "force-dynamic";

export default async function PerfilAutor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: autor } = await supabase.from("perfis_autor").select("*").eq("id", id).maybeSingle();
  if (!autor) return <p className="p-10 text-center text-[#c9a86a]">Autor não encontrado.</p>;

  const { count: seguidores } = await supabase
    .from("seguidores").select("*", { count: "exact", head: true }).eq("autor_id", id);

  const livros = await buscarLivros({ limite: 200 });

  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <BackButton fallbackHref="/livros" />
      <div className="mb-10">
        <h1 className="font-title text-3xl tracking-widest text-[#e6c98a]">{autor.nome}</h1>
        {autor.bio && <p className="mt-4 leading-relaxed text-[#e8e3d8]/90">{autor.bio}</p>}
        <p className="mt-3 text-sm text-[#c9a86a]/70">{seguidores ?? 0} seguidores</p>
        <div className="mt-4"><SeguirAutor autorId={id} /></div>
      </div>
      <h2 className="font-title mb-6 text-xl tracking-[0.25em] text-[#e6c98a]">LIVROS PUBLICADOS</h2>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {livros.filter((l) => l.autor_id === id).map((livro) => (
          <BookCard key={livro.id} livro={livro} />
        ))}
      </div>
    </section>
  );
}
