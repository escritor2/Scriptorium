// POST /api/acervo/leituras { livro_id, capitulo, usuario_id? }
// Liga o contador de leituras do Scriptorium à leitura no Meu Acervo.
// Reaproveita registrar_leitura (1 linha por visitante/capítulo/dia):
// visitante = "acervo:<usuario_id>" ou "acervo:anonimo".
import { NextResponse } from "next/server";
import { capituloLiberado, ehUuid, inteiroEntre, type CapituloBruto } from "@/lib/acervo";
import { acervoDb, barrarSemChave, erroJson, lerJson } from "@/lib/acervoDb";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const barrado = barrarSemChave(req);
  if (barrado) return barrado;

  const corpo = await lerJson(req);
  const livroId = corpo?.livro_id;
  const capitulo = inteiroEntre(corpo?.capitulo, 1, 100000);
  if (!ehUuid(livroId) || capitulo === null) {
    return erroJson("livro_id e capitulo são obrigatórios.");
  }
  const usuarioId = ehUuid(corpo?.usuario_id) ? corpo.usuario_id : null;

  const db = acervoDb();
  const { data: cap } = await db
    .from("capitulos")
    .select("id, numero, titulo, status, publicado_em")
    .eq("livro_id", livroId)
    .eq("numero", capitulo)
    .maybeSingle();
  if (!cap || !capituloLiberado(cap as CapituloBruto)) {
    return erroJson("Capítulo publicado não encontrado.", 404);
  }

  const { error } = await db.rpc("registrar_leitura", {
    p_livro: livroId,
    p_capitulo: capitulo,
    p_visitante: "acervo:" + (usuarioId ?? "anonimo"),
  });
  if (error) return erroJson("Falha ao registrar leitura: " + error.message, 500);

  return NextResponse.json({ data: { registrado: true } });
}
