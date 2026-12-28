// GET /api/acervo/novidades?desde=DATA — o que o Meu Acervo precisa
// sincronizar: livros com capítulo liberado/editado desde a data (ou
// criados/editados), cada um com a lista de capítulos liberados, mais
// os tombstones (removidos) para despublicação não depender do sync full.
// Sem ?desde= devolve tudo (equivale ao sync completo).
import { NextResponse } from "next/server";
import {
  capituloLiberado,
  livroVisivelNoAcervo,
  mapearCapituloMeta,
  mapearLivro,
  parseDesde,
  type CapituloBruto,
  type LivroBruto,
} from "@/lib/acervo";
import { acervoDb, barrarSemChave, erroJson } from "@/lib/acervoDb";

export const dynamic = "force-dynamic";

type Tombstone = {
  livro_id: string;
  capitulo_id: string | null;
  numero: number | null;
  removido_em: string;
  motivo: string | null;
};

export async function GET(req: Request) {
  const barrado = barrarSemChave(req);
  if (barrado) return barrado;

  const desde = parseDesde(new URL(req.url).searchParams.get("desde"));
  if (desde === "invalido") return erroJson("Parâmetro desde inválido (use ISO 8601).");

  const db = acervoDb();
  const agora = new Date();

  // capítulos liberados (todos, para montar as listas) e quais livros mudaram
  const { data: capitulos, error: erroCaps } = await db
    .from("capitulos")
    .select("id, livro_id, numero, titulo, status, publicado_em, atualizado_em, palavras")
    .eq("status", "publicado")
    .not("publicado_em", "is", null)
    .lte("publicado_em", agora.toISOString())
    .order("numero")
    .limit(5000);
  if (erroCaps) return erroJson("Falha nas novidades: " + erroCaps.message, 500);

  const liberados = ((capitulos ?? []) as CapituloBruto[]).filter((c) =>
    capituloLiberado(c, agora)
  );
  const capsPorLivro = new Map<string, CapituloBruto[]>();
  const livrosMudados = new Set<string>();
  for (const c of liberados) {
    const lista = capsPorLivro.get(c.livro_id!) ?? [];
    lista.push(c);
    capsPorLivro.set(c.livro_id!, lista);
    if (
      !desde ||
      (c.publicado_em && c.publicado_em >= desde) ||
      (c.atualizado_em && c.atualizado_em >= desde)
    ) {
      livrosMudados.add(c.livro_id!);
    }
  }

  const { data: livros, error: erroLivros } = await db
    .from("livros_publicos")
    .select("*")
    .order("criado_em", { ascending: false })
    .limit(1000);
  if (erroLivros) return erroJson("Falha nas novidades: " + erroLivros.message, 500);

  const data = ((livros ?? []) as LivroBruto[])
    .filter(livroVisivelNoAcervo)
    .filter(
      (l) =>
        !desde ||
        livrosMudados.has(l.id) ||
        (l.criado_em && l.criado_em >= desde) ||
        (l.atualizado_em && l.atualizado_em >= desde)
    )
    .map((l) => ({
      ...mapearLivro(l),
      capitulos: (capsPorLivro.get(l.id) ?? []).map(mapearCapituloMeta),
    }));

  // tombstones (migração 0004). Se a tabela ainda não existir, devolve
  // lista vazia em vez de quebrar o sync: o --full do Acervo reconcilia.
  let removidos: { livro_id: string; capitulo_id: string | null; numero: number | null; removido_em: string }[] = [];
  let q = db
    .from("acervo_removidos")
    .select("livro_id, capitulo_id, numero, removido_em, motivo")
    .order("removido_em", { ascending: true })
    .limit(1000);
  if (desde) q = q.gte("removido_em", desde);
  const { data: tombstones, error: erroTomb } = await q;
  if (!erroTomb && tombstones) {
    // capítulo/livro que voltou a estar liberado não é mais remoção:
    // sem este filtro, republicar e sincronizar apagaria de novo.
    const capsVivos = new Set(liberados.map((c) => c.id));
    const livrosVivos = new Set(
      ((livros ?? []) as LivroBruto[]).filter(livroVisivelNoAcervo).map((l) => l.id)
    );
    removidos = (tombstones as Tombstone[])
      .filter((t) => (t.capitulo_id ? !capsVivos.has(t.capitulo_id) : !livrosVivos.has(t.livro_id)))
      .map((t) => ({
        livro_id: t.livro_id,
        capitulo_id: t.capitulo_id,
        numero: t.numero,
        removido_em: t.removido_em,
      }));
  }

  return NextResponse.json({
    data,
    removidos,
    desde,
    gerado_em: agora.toISOString(),
  });
}
