// Consultas de livros usadas pelas páginas públicas e pela API do Acervo.
// Tudo passa pela view "livros_publicos" (migração 0003), que já traz
// nome do autor, nº de capítulos publicados, leituras e média de estrelas.
import { supabase } from "@/lib/supabase";
import type { LivroPublico, StatusLivro } from "@/lib/types";

export const ORDENS = {
  recentes: "Mais recentes",
  populares: "Mais populares",
  avaliados: "Melhor avaliados",
  atualizados: "Atualizados recentemente",
} as const;
export type Ordem = keyof typeof ORDENS;

export const STATUS: Record<StatusLivro, string> = {
  em_andamento: "Em andamento",
  concluido: "Concluído",
};

export type FiltroLivros = {
  busca?: string;
  genero?: string;
  status?: string;
  tag?: string;
  ordem?: string;
  limite?: number;
};

// Remove caracteres que têm significado na sintaxe de filtro do PostgREST
// (vírgula, parênteses, curingas), para a busca do usuário não quebrar a query.
function limparBusca(texto: string): string {
  return texto.replace(/[,()%*\\:."']/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

export async function buscarLivros(f: FiltroLivros = {}): Promise<LivroPublico[]> {
  let q = supabase.from("livros_publicos").select("*");

  const busca = f.busca ? limparBusca(f.busca) : "";
  if (busca) q = q.or(`titulo.ilike.%${busca}%,autor_nome.ilike.%${busca}%`);
  if (f.genero) q = q.eq("genero", f.genero);
  if (f.status && f.status in STATUS) q = q.eq("status", f.status);
  if (f.tag) q = q.contains("tags", [f.tag]);

  const ordem: Ordem = f.ordem && f.ordem in ORDENS ? (f.ordem as Ordem) : "recentes";
  if (ordem === "populares") {
    q = q.order("leituras_semana", { ascending: false }).order("total_leituras", { ascending: false });
  } else if (ordem === "avaliados") {
    q = q.order("media_estrelas", { ascending: false }).order("num_avaliacoes", { ascending: false });
  } else if (ordem === "atualizados") {
    q = q.order("ultimo_capitulo_em", { ascending: false, nullsFirst: false });
  }
  q = q.order("criado_em", { ascending: false });

  if (f.limite) q = q.limit(f.limite);

  const { data, error } = await q;
  if (error) {
    console.error("[Scriptorium] Falha ao buscar livros (a migração 0003 foi rodada?):", error.message);
    return [];
  }
  return (data ?? []) as LivroPublico[];
}

export async function buscarLivro(id: string): Promise<LivroPublico | null> {
  const { data } = await supabase.from("livros_publicos").select("*").eq("id", id).maybeSingle();
  return (data as LivroPublico | null) ?? null;
}

// ---------- Destaques com rotação ----------

// Pontuação: leituras da semana pesam mais, depois avaliação, depois novidade.
function pontuacao(l: LivroPublico, agora: number): number {
  const dias = (agora - new Date(l.criado_em).getTime()) / 86_400_000;
  const novidade = Math.max(0, 30 - dias) / 30; // 1 = criado hoje, 0 = 30+ dias
  const avaliacao = l.num_avaliacoes > 0 ? (l.media_estrelas / 5) * Math.min(1, l.num_avaliacoes / 5) : 0;
  return l.leituras_semana * 3 + l.total_leituras * 0.2 + avaliacao * 10 + novidade * 6;
}

// Embaralhamento determinístico por semente: todo mundo vê a mesma seleção
// no mesmo período, e ela muda sozinha quando o período vira.
function embaralhar<T>(itens: T[], semente: number): T[] {
  const copia = [...itens];
  let s = semente >>> 0 || 1;
  for (let i = copia.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

const ROTACAO_HORAS = 6;

export async function destaques(qtd = 4): Promise<LivroPublico[]> {
  const todos = await buscarLivros({ limite: 200 });
  const comLeitura = todos.filter((l) => l.num_capitulos > 0);
  const base = comLeitura.length >= qtd ? comLeitura : todos;
  const agora = Date.now();
  // o "pódio" é o triplo do que será exibido; dentro dele a seleção gira
  const podio = [...base].sort((a, b) => pontuacao(b, agora) - pontuacao(a, agora)).slice(0, qtd * 3);
  return embaralhar(podio, Math.floor(agora / (ROTACAO_HORAS * 3_600_000))).slice(0, qtd);
}

// ---------- Utilidades de exibição ----------

// ~200 palavras por minuto é a média de leitura em português
export function tempoLeitura(palavras: number): string {
  const min = Math.max(1, Math.round(palavras / 200));
  if (min < 60) return min + " min";
  const h = Math.floor(min / 60);
  const resto = min % 60;
  return resto ? `${h} h ${resto} min` : `${h} h`;
}

export function formatarNumero(n: number): string {
  return n.toLocaleString("pt-BR");
}
