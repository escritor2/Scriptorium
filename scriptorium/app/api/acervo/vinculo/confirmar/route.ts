// POST /api/acervo/vinculo/confirmar { codigo }
// Quem confirma é a pessoa LOGADA no Scriptorium (tela /autor/vincular-acervo),
// digitando o código que o Meu Acervo mostrou. Nenhuma senha viaja.
// Guardamos só o sha256 do código + o usuario_id; o Acervo descobre o
// vínculo pelo GET /api/acervo/vinculo/estado?codigo_hash= (com a chave).
import { NextResponse } from "next/server";
import { hashCodigo, normalizarCodigo } from "@/lib/acervo";
import { acervoDb, erroJson, lerJson } from "@/lib/acervoDb";
import { autorLogado } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const autor = await autorLogado();
  if (!autor) {
    return erroJson(
      "Entre no Scriptorium para confirmar o código de vínculo.",
      401
    );
  }

  const corpo = await lerJson(req);
  const codigo = normalizarCodigo(corpo?.codigo);
  if (!codigo) return erroJson("Código inválido. Confira o código do Meu Acervo.");

  const codigoHash = hashCodigo(codigo);
  const agora = new Date();
  const expira = new Date(agora.getTime() + 24 * 60 * 60 * 1000);

  const { error } = await acervoDb().from("acervo_vinculos").upsert(
    {
      codigo_hash: codigoHash,
      usuario_id: autor.id,
      confirmado_em: agora.toISOString(),
      expira_em: expira.toISOString(),
    },
    { onConflict: "codigo_hash" }
  );
  if (error) {
    return erroJson(
      "Falha ao confirmar vínculo (a migração 0004 foi rodada?): " + error.message,
      500
    );
  }

  return NextResponse.json({ data: { vinculado: true, usuario_id: autor.id } });
}
