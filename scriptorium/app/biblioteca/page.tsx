"use client";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import BookCard from "@/components/BookCard";
import Link from "next/link";

export default function Biblioteca() {
  const [logado, setLogado] = useState(false);
  const [itens, setItens] = useState<any[]>([]);
  const [filtro, setFiltro] = useState("todos");

  useEffect(() => {
    const sb = supabaseBrowser();
    sb.auth.getSession().then(async ({ data }) => {
      if (!data.session) { setLogado(false); return; }
      setLogado(true);
      const { data: rows } = await sb.from("estante").select("status, favorito, livro_id, livros_publicos(*)").eq("usuario_id", data.session.user.id);
      setItens(rows ?? []);
    });
  }, []);

  const filtrados = itens.filter((i) => {
    if (filtro === "favoritos") return i.favorito;
    if (filtro === "todos") return true;
    return i.status === filtro;
  });

  if (!logado) {
    return <p className="p-10 text-center text-[#c9a86a]">Entre para ver sua biblioteca. <Link href="/autor/login" className="underline">Login</Link></p>;
  }

  return (
    <section className="mx-auto max-w-6xl px-6 py-16">
      <h1 className="font-title mb-8 text-center text-2xl tracking-[0.25em] text-[#e6c98a]">MINHA BIBLIOTECA</h1>
      <div className="mb-8 flex flex-wrap gap-3">
        {["todos","lendo","quero_ler","concluido","favoritos"].map((f) => (
          <button key={f} onClick={() => setFiltro(f)} className={"rounded border px-3 py-1 text-sm " + (filtro === f ? "border-[#e6c98a] text-[#e6c98a]" : "border-[#c9a86a]/40 text-[#c9a86a]")}>
            {f === "todos" ? "Todos" : f === "lendo" ? "Lendo" : f === "quero_ler" ? "Quero ler" : f === "concluido" ? "Concluídos" : "Favoritos"}
          </button>
        ))}
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {filtrados.map((i) => i.livros_publicos && <BookCard key={i.livro_id} livro={i.livros_publicos} />)}
      </div>
    </section>
  );
}