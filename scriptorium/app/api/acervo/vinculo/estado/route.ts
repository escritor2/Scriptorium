// GET /api/acervo/vinculo/estado?codigo_hash=SHA256
// O Meu Acervo pergunta (servidor-servidor, X-Acervo-Key) se o código
// que ele gerou já foi confirmado no Scriptorium. Só o hash viaja.
import { NextResponse } from "next/server";
import { hashValido } from "@/lib/acervo";
import { acervoDb, barrarSemChave, erroJson } from "@/lib/acervoDb";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const barrado = barrarSemChave(req);
  if (barrado) return barrado;

  const codigoHash = new URL(req.url).searchParams.get("codigo_hash");
  if (!hashValido(codigoHash)) return erroJson("codigo_hash inválido.");

  const { data, error } = await acervoDb()
    .from("acervo_vinculos")
    .select("usuario_id, confirmado_em, expira_em")
    .eq("codigo_hash", codigoHash)
    .maybeSingle();
  if (error) return erroJson("Falha ao consultar vínculo: " + error.message, 500);

  if (!data || new Date(data.expira_em).getTime() < Date.now()) {
    return NextResponse.json({ data: { vinculado: false, usuario_id: null } });
  }
  return NextResponse.json({
    data: {
      vinculado: true,
      usuario_id: data.usuario_id,
      confirmado_em: data.confirmado_em,
    },
  });
}
