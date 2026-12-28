// POST /api/acervo/avaliacoes { usuario_id, livro_id, estrelas, texto? }
// Avaliação feita no Meu Acervo mora no Scriptorium (1 por pessoa/livro).
import { NextResponse } from "next/server";
import { ehUuid, inteiroEntre } from "@/lib/acervo";
import { acervoDb, barrarSemChave, conferirUsuarioELivro, erroJson, lerJson } from "@/lib/acervoDb";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const barrado = barrarSemChave(req);
  if (barrado) return barrado;

  const corpo = await lerJson(req);
  const usuarioId = corpo?.usuario_id;
  const livroId = corpo?.livro_id;
  const estrelas = inteiroEntre(corpo?.estrelas, 1, 5);
  if (!ehUuid(usuarioId) || !ehUuid(livroId) || estrelas === null) {
    return erroJson("usuario_id, livro_id e estrelas (1 a 5) são obrigatórios.");
  }
  const texto =
    typeof corpo?.texto === "string" && corpo.texto.trim()
      ? corpo.texto.trim().slice(0, 4000)
      : null;

  const db = acervoDb();
  const problema = await conferirUsuarioELivro(db, usuarioId, livroId);
  if (problema) return erroJson(problema, 404);

  const { data, error } = await db
    .from("avaliacoes")
    .upsert(
      {
        livro_id: livroId,
        usuario_id: usuarioId,
        estrelas,
        ...(texto !== null ? { texto } : {}),
        atualizado_em: new Date().toISOString(),
      },
      { onConflict: "livro_id,usuario_id" }
    )
    .select("livro_id, usuario_id, estrelas, atualizado_em")
    .single();
  if (error) return erroJson("Falha ao avaliar: " + error.message, 500);

  return NextResponse.json({ data });
}
