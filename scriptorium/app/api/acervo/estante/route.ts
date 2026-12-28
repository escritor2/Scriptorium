// POST /api/acervo/estante { usuario_id, livro_id, na_estante, favorito?, status? }
// Espelho da estante do Meu Acervo (conta ligada). Vale o último a escrever.
import { NextResponse } from "next/server";
import { ehUuid, statusEstanteValido } from "@/lib/acervo";
import { acervoDb, barrarSemChave, conferirUsuarioELivro, erroJson, lerJson } from "@/lib/acervoDb";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const barrado = barrarSemChave(req);
  if (barrado) return barrado;

  const corpo = await lerJson(req);
  const usuarioId = corpo?.usuario_id;
  const livroId = corpo?.livro_id;
  if (!ehUuid(usuarioId) || !ehUuid(livroId)) {
    return erroJson("usuario_id e livro_id são obrigatórios.");
  }
  if (typeof corpo?.na_estante !== "boolean" && typeof corpo?.favorito !== "boolean") {
    return erroJson("Informe na_estante (true/false) ou favorito.");
  }
  if (corpo?.status !== undefined && corpo.status !== null && !statusEstanteValido(corpo.status)) {
    return erroJson("status inválido (lendo, quero_ler ou concluido).");
  }

  const db = acervoDb();
  const problema = await conferirUsuarioELivro(db, usuarioId, livroId);
  if (problema) return erroJson(problema, 404);

  if (corpo.na_estante === false) {
    const { error } = await db
      .from("estante")
      .delete()
      .eq("usuario_id", usuarioId)
      .eq("livro_id", livroId);
    if (error) return erroJson("Falha ao tirar da estante: " + error.message, 500);
    return NextResponse.json({ data: { na_estante: false, favorito: false } });
  }

  const { data: atual } = await db
    .from("estante")
    .select("status, favorito")
    .eq("usuario_id", usuarioId)
    .eq("livro_id", livroId)
    .maybeSingle();

  const linha = {
    usuario_id: usuarioId,
    livro_id: livroId,
    status: statusEstanteValido(corpo.status) ? corpo.status : atual?.status ?? "quero_ler",
    favorito: typeof corpo.favorito === "boolean" ? corpo.favorito : atual?.favorito ?? false,
    atualizado_em: new Date().toISOString(),
  };
  const { error } = await db
    .from("estante")
    .upsert(linha, { onConflict: "usuario_id,livro_id" });
  if (error) return erroJson("Falha ao salvar na estante: " + error.message, 500);

  return NextResponse.json({
    data: { na_estante: true, favorito: linha.favorito, status: linha.status },
  });
}
