// components/BookCard.tsx
import Link from "next/link";
import type { LivroPublico } from "@/lib/types";
import { STATUS, formatarNumero } from "@/lib/livros";

export default function BookCard({ livro }: { livro: LivroPublico }) {
  const temCapitulos = livro.num_capitulos > 0;
  return (
    <article className="flex flex-col overflow-hidden rounded-lg border border-[#c9a86a]/40 bg-[#141b2e]/80 shadow-[0_0_18px_rgba(201,168,106,0.12)] backdrop-blur">
      <div className="relative aspect-[2/3] w-full p-3">
        {livro.capa_url ? (
          <img src={livro.capa_url} alt={`Capa de ${livro.titulo}`} className="h-full w-full rounded object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center rounded border border-[#c9a86a]/50 bg-gradient-to-br from-[#233052] to-[#0d1428] p-3">
            <span className="font-title text-center text-sm tracking-widest text-[#e6c98a]">{livro.titulo}</span>
          </div>
        )}
        <span className="font-title absolute left-5 top-5 rounded bg-[#0b1020]/85 px-2 py-0.5 text-[0.55rem] tracking-[0.15em] text-[#e6c98a]">
          {STATUS[livro.status]?.toUpperCase() ?? ""}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3 text-center">
        <h3 className="font-title text-xs uppercase tracking-[0.15em] text-[#e6c98a]">{livro.titulo}</h3>
        {livro.autor_nome && <p className="text-[0.7rem] text-[#c9a86a]/70">por {livro.autor_nome}</p>}
        <p className="flex text-[0.65rem] justify-center gap-3 text-[#c9a86a]/70">
          {livro.num_avaliacoes > 0 && <span title="Média das avaliações">★ {Number(livro.media_estrelas).toFixed(1)}</span>}
          <span title="Leitores">👁 {formatarNumero(livro.total_leituras)}</span>
          <span title="Capítulos publicados">§ {livro.num_capitulos}</span>
        </p>
        <p className="flex-1 text-xs leading-relaxed text-[#cfd6e4]/80 line-clamp-3">{livro.descricao}</p>
        <div className="flex flex-col items-center gap-2 pt-1">
          <Link href={`/livro/${livro.id}`} className="placa w-full text-center !py-1.5 !text-[0.65rem]">DETALHES</Link>
          {temCapitulos && (
            <Link href={`/livro/${livro.id}/capitulo/1`} className="placa placa-escura w-full text-center !py-1.5 !text-[0.65rem]">
              LER AGORA
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
