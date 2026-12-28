// GET /api/acervo/livros/:id — detalhe + capítulos publicados/liberados
// (sem o texto; o texto vem de /capitulos/:numero). Livro só com
// rascunho/agendado responde 404, igual a livro que não existe.
import { NextResponse } from "next/server";
import {
  capituloLiberado,
  ehUuid,
  livroVisivelNoAcervo,
  mapearCapituloMeta,
  mapearLivro,
  type CapituloBruto,
  type LivroBruto,
} from "@/lib/acervo";
import { acervoDb, barrarSemChave, erroJson } from "@/lib/acervoDb";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const barrado = barrarSemChave(req);
  if (barrado) return barrado;

  const { id } = await ctx.params;
  if (!ehUuid(id)) return erroJson("Livro não encontrado.", 404);

  const db = acervoDb();
  const agora = new Date().toISOString();
  const [{ data: livro, error }, { data: capitulos }] = await Promise.all([
    db.from("livros_publicos").select("*").eq("id", id).maybeSingle(),
    db
      .from("capitulos")
      .select("id, livro_id, numero, titulo, status, publicado_em, atualizado_em, palavras")
      .eq("livro_id", id)
      .eq("status", "publicado")
      .not("publicado_em", "is", null)
      .lte("publicado_em", agora)
      .order("numero"),
  ]);
  if (error) return erroJson("Falha ao buscar livro: " + error.message, 500);
  if (!livro || !livroVisivelNoAcervo(livro as LivroBruto)) {
    return erroJson("Livro não encontrado.", 404);
  }

  const liberados = ((capitulos ?? []) as CapituloBruto[]).filter((c) =>
    capituloLiberado(c)
  );
  return NextResponse.json({
    data: { ...mapearLivro(livro as LivroBruto), capitulos: liberados.map(mapearCapituloMeta) },
  });
}
