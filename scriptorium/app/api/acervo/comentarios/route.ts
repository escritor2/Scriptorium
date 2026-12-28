// POST /api/acervo/comentarios { usuario_id, livro_id, capitulo?, capitulo_id?, texto, idempotencia? }
// Comentário feito lendo no Meu Acervo mora no Scriptorium (decisão do
// Passo 0). Só em capítulo publicado e liberado. "idempotencia" opcional
// evita duplicar se o Acervo reenviar o mesmo comentário.
import { NextResponse } from "next/server";
import { capituloLiberado, ehUuid, inteiroEntre, type CapituloBruto } from "@/lib/acervo";
import { acervoDb, barrarSemChave, conferirUsuarioELivro, erroJson, lerJson } from "@/lib/acervoDb";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const barrado = barrarSemChave(req);
  if (barrado) return barrado;

  const corpo = await lerJson(req);
  const usuarioId = corpo?.usuario_id;
  const livroId = corpo?.livro_id;
  const texto = typeof corpo?.texto === "string" ? corpo.texto.trim() : "";
  if (!ehUuid(usuarioId) || !ehUuid(livroId) || !texto) {
    return erroJson("usuario_id, livro_id e texto são obrigatórios.");
  }
  if (texto.length > 2000) return erroJson("Comentário pode ter no máximo 2000 caracteres.");

  const db = acervoDb();
  const problema = await conferirUsuarioELivro(db, usuarioId, livroId);
  if (problema) return erroJson(problema, 404);

  // resolve o capítulo: por id, por número, ou o primeiro liberado
  let q = db
    .from("capitulos")
    .select("id, livro_id, numero, titulo, status, publicado_em")
    .eq("livro_id", livroId)
    .eq("status", "publicado")
    .not("publicado_em", "is", null)
    .lte("publicado_em", new Date().toISOString());
  if (ehUuid(corpo?.capitulo_id)) q = q.eq("id", corpo.capitulo_id);
  else if (inteiroEntre(corpo?.capitulo, 1, 100000) !== null) {
    q = q.eq("numero", inteiroEntre(corpo?.capitulo, 1, 100000)!);
  }
  const { data: capitulo } = await q.order("numero").limit(1).maybeSingle();
  if (!capitulo || !capituloLiberado(capitulo as CapituloBruto)) {
    return erroJson("Capítulo publicado não encontrado para comentar.", 404);
  }

  const idempotencia =
    typeof corpo?.idempotencia === "string" && corpo.idempotencia.length <= 128
      ? corpo.idempotencia
      : null;
  if (idempotencia) {
    const { data: existente } = await db
      .from("comentarios")
      .select("id, capitulo_id, criado_em")
      .eq("acervo_idempotencia", idempotencia)
      .maybeSingle();
    if (existente) return NextResponse.json({ data: existente, duplicado: true });
  }

  const { data, error } = await db
    .from("comentarios")
    .insert({
      capitulo_id: capitulo.id,
      usuario_id: usuarioId,
      texto,
      ...(idempotencia ? { acervo_idempotencia: idempotencia } : {}),
    })
    .select("id, capitulo_id, criado_em")
    .single();
  if (error) return erroJson("Falha ao comentar: " + error.message, 500);

  return NextResponse.json({ data }, { status: 201 });
}
