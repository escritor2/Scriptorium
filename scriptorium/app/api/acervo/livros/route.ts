// GET /api/acervo/livros — catálogo para o Meu Acervo sincronizar.
// Só livros com pelo menos um capítulo publicado e liberado.
// Header obrigatório: X-Acervo-Key (servidor-servidor, nunca no navegador).
import { NextResponse } from "next/server";
import { livroVisivelNoAcervo, mapearLivro, type LivroBruto } from "@/lib/acervo";
import { acervoDb, barrarSemChave, erroJson } from "@/lib/acervoDb";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const barrado = barrarSemChave(req);
  if (barrado) return barrado;

  const { data, error } = await acervoDb()
    .from("livros_publicos")
    .select("*")
    .order("criado_em", { ascending: false })
    .limit(1000);
  if (error) return erroJson("Falha ao listar livros: " + error.message, 500);

  const livros = ((data ?? []) as LivroBruto[])
    .filter(livroVisivelNoAcervo)
    .map(mapearLivro);
  return NextResponse.json({ data: livros });
}
