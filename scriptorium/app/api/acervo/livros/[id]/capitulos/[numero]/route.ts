// GET /api/acervo/livros/:id/capitulos/:numero — texto de um capítulo
// publicado e liberado, com paragrafos[] na mesma quebra da tela de
// leitura (posição capítulo+parágrafo bate nos dois apps).
// Rascunho/agendado/inexistente: 404, sem revelar que existe.
import { NextResponse } from "next/server";
import {
  capituloLiberado,
  ehUuid,
  inteiroEntre,
  mapearCapituloCompleto,
  type CapituloBruto,
} from "@/lib/acervo";
import { acervoDb, barrarSemChave, erroJson } from "@/lib/acervoDb";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string; numero: string }> }
) {
  const barrado = barrarSemChave(req);
  if (barrado) return barrado;

  const { id, numero: numeroBruto } = await ctx.params;
  const numero = inteiroEntre(numeroBruto, 1, 100000);
  if (!ehUuid(id) || numero === null) return erroJson("Capítulo não encontrado.", 404);

  const { data, error } = await acervoDb()
    .from("capitulos")
    .select("id, livro_id, numero, titulo, conteudo, status, publicado_em, atualizado_em, palavras")
    .eq("livro_id", id)
    .eq("numero", numero)
    .eq("status", "publicado")
    .not("publicado_em", "is", null)
    .lte("publicado_em", new Date().toISOString())
    .maybeSingle();
  if (error) return erroJson("Falha ao buscar capítulo: " + error.message, 500);
  if (!data || !capituloLiberado(data as CapituloBruto)) {
    return erroJson("Capítulo não encontrado.", 404);
  }

  return NextResponse.json({ data: mapearCapituloCompleto(data as CapituloBruto) });
}
