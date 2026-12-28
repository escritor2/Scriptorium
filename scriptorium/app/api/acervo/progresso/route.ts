// POST /api/acervo/progresso { usuario_id, livro_id, capitulo, paragrafo, trecho? }
// Progresso lido no Meu Acervo vira o marcador automático (tipo "auto")
// do Scriptorium, no mesmo formato capítulo+parágrafo. Vale o último a
// escrever (regra combinada no contrato); o marcador manual não é tocado.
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
  const capitulo = inteiroEntre(corpo?.capitulo, 1, 100000);
  const paragrafo = inteiroEntre(corpo?.paragrafo, 0, 100000);
  if (!ehUuid(usuarioId) || !ehUuid(livroId) || capitulo === null || paragrafo === null) {
    return erroJson("usuario_id, livro_id, capitulo e paragrafo são obrigatórios.");
  }
  const trecho =
    typeof corpo?.trecho === "string" ? corpo.trecho.slice(0, 60) : null;

  const db = acervoDb();
  const problema = await conferirUsuarioELivro(db, usuarioId, livroId);
  if (problema) return erroJson(problema, 404);

  const { error } = await db.from("marcadores").upsert(
    {
      usuario_id: usuarioId,
      livro_id: livroId,
      tipo: "auto",
      capitulo,
      paragrafo,
      trecho,
      atualizado_em: new Date().toISOString(),
    },
    { onConflict: "usuario_id,livro_id,tipo" }
  );
  if (error) return erroJson("Falha ao salvar progresso: " + error.message, 500);

  return NextResponse.json({ data: { capitulo, paragrafo } });
}
