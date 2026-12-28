// lib/acervo.ts — núcleo da API do Acervo (mescla Scriptorium → Meu Acervo).
//
// Só funções puras + a checagem da chave de integração. Nenhum acesso a
// banco aqui: as rotas em app/api/acervo/* usam lib/acervoDb.ts.
// Regra de ouro da mescla: capítulo só sai se estiver PUBLICADO e
// LIBERADO (publicado_em no passado). Rascunho e agendado nunca saem.
import { createHash, timingSafeEqual } from "node:crypto";

// ---------------------------------------------------------------- chave

// A chave mora só em variável de ambiente do servidor (ACERVO_API_KEY),
// com o mesmo valor no .env do Laravel (SCRIPTORIUM_API_KEY).
// Sem variável definida a API fecha (503 nas rotas), nunca abre.
export function chaveConfigurada(): boolean {
  return Boolean(process.env.ACERVO_API_KEY);
}

export function chaveValida(req: Request): boolean {
  const esperada = process.env.ACERVO_API_KEY ?? "";
  const recebida = req.headers.get("x-acervo-key") ?? "";
  if (!esperada || !recebida) return false;
  const a = Buffer.from(esperada);
  const b = Buffer.from(recebida);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

// ------------------------------------------------------- publicado/liberado

export type CapituloBruto = {
  id: string;
  livro_id?: string;
  numero: number;
  titulo: string;
  conteudo?: string | null;
  status?: string | null;
  publicado_em?: string | null;
  atualizado_em?: string | null;
  palavras?: number | null;
};

export function capituloLiberado(c: CapituloBruto, agora: Date = new Date()): boolean {
  if (c.status !== "publicado") return false;
  if (!c.publicado_em) return false; // publicado sem data = não liberado (igual à RLS)
  const quando = new Date(c.publicado_em).getTime();
  return Number.isFinite(quando) && quando <= agora.getTime();
}

// Mesma quebra de parágrafos da tela de leitura (app/livro/[id]/capitulo):
// posição salva no Acervo (capítulo + parágrafo) bate com a do Scriptorium.
export function paragrafosDe(conteudo: string | null | undefined): string[] {
  return String(conteudo ?? "")
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
}

// ------------------------------------------------------------------ livro

export type LivroBruto = {
  id: string;
  titulo: string;
  descricao?: string | null;
  sinopse?: string | null;
  genero?: string | null;
  capa_url?: string | null;
  criado_em?: string | null;
  atualizado_em?: string | null;
  autor_id?: string | null;
  autor_nome?: string | null;
  status?: string | null;
  tags?: string[] | null;
  num_capitulos?: number | null;
  palavras?: number | null;
  ultimo_capitulo_em?: string | null;
  total_leituras?: number | null;
  media_estrelas?: number | string | null;
  num_avaliacoes?: number | null;
};

// Formato do contrato com o Meu Acervo (ver README da entrega do Acervo).
// Nunca expõe e-mail nem dado privado: só o que a view livros_publicos já mostra.
export function mapearLivro(l: LivroBruto) {
  return {
    id: l.id,
    titulo: l.titulo,
    autor: { id: l.autor_id ?? null, nome: l.autor_nome ?? null },
    descricao: l.descricao ?? null,
    sinopse: l.sinopse ?? l.descricao ?? null,
    capa: l.capa_url ?? null,
    capa_url: l.capa_url ?? null,
    genero: l.genero ?? null,
    tags: Array.isArray(l.tags) ? l.tags : [],
    status: l.status ?? "em_andamento",
    capitulos_count: Number(l.num_capitulos ?? 0),
    palavras: Number(l.palavras ?? 0),
    total_leituras: Number(l.total_leituras ?? 0),
    media_estrelas: Number(l.media_estrelas ?? 0),
    num_avaliacoes: Number(l.num_avaliacoes ?? 0),
    criado_em: l.criado_em ?? null,
    atualizado_em: l.atualizado_em ?? l.ultimo_capitulo_em ?? l.criado_em ?? null,
    ultimo_capitulo_em: l.ultimo_capitulo_em ?? null,
  };
}

// Livro só entra no catálogo do Acervo se tiver capítulo liberado:
// livro só com rascunho/agendado não vaza nem o título.
export function livroVisivelNoAcervo(l: LivroBruto): boolean {
  return Number(l.num_capitulos ?? 0) > 0;
}

export function mapearCapituloMeta(c: CapituloBruto) {
  return {
    id: c.id,
    numero: c.numero,
    titulo: c.titulo,
    status: "publicado",
    palavras: Number(c.palavras ?? 0),
    publicado_em: c.publicado_em ?? null,
    atualizado_em: c.atualizado_em ?? c.publicado_em ?? null,
  };
}

export function mapearCapituloCompleto(c: CapituloBruto) {
  const paragrafos = paragrafosDe(c.conteudo);
  return {
    ...mapearCapituloMeta(c),
    livro_id: c.livro_id ?? null,
    conteudo: c.conteudo ?? "",
    paragrafos,
  };
}

// ---------------------------------------------------------------- vínculo

// O Acervo gera código "XXXX-XXXX" (maiúsculas) e guarda só o sha256 dele.
// Aqui normalizamos o que a pessoa digitar e comparamos por hash:
// o código puro nunca é gravado no Scriptorium.
export function normalizarCodigo(bruto: unknown): string | null {
  if (typeof bruto !== "string") return null;
  const limpo = bruto.trim().toUpperCase().replace(/\s+/g, "");
  if (/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(limpo)) return limpo;
  if (/^[A-Z0-9]{8}$/.test(limpo)) return limpo.slice(0, 4) + "-" + limpo.slice(4);
  return null;
}

export function hashCodigo(codigoNormalizado: string): string {
  return createHash("sha256").update(codigoNormalizado).digest("hex");
}

export function hashValido(bruto: unknown): bruto is string {
  return typeof bruto === "string" && /^[a-f0-9]{64}$/.test(bruto);
}

// -------------------------------------------------------------- validações

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function ehUuid(v: unknown): v is string {
  return typeof v === "string" && UUID_RE.test(v);
}

export function inteiroEntre(v: unknown, min: number, max: number): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  if (!Number.isInteger(n) || n < min || n > max) return null;
  return n;
}

export const STATUS_ESTANTE = ["lendo", "quero_ler", "concluido"] as const;
export type StatusEstante = (typeof STATUS_ESTANTE)[number];
export function statusEstanteValido(v: unknown): v is StatusEstante {
  return typeof v === "string" && (STATUS_ESTANTE as readonly string[]).includes(v);
}

// Data do ?desde= das novidades: ISO válido ou null (sem desde = tudo).
export function parseDesde(bruto: string | null): string | null | "invalido" {
  if (!bruto) return null;
  const t = new Date(bruto).getTime();
  if (!Number.isFinite(t)) return "invalido";
  return new Date(t).toISOString();
}
