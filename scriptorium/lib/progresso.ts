// Progresso de leitura de um livro.
//  - Quem está LOGADO: fica no banco (tabela "marcadores"), ligado à conta,
//    então acompanha a pessoa em qualquer aparelho e cada conta tem o seu.
//  - Quem NÃO está logado (ou se o banco falhar): fica no localStorage do navegador.
//
// O estado vive em um pequeno "store" de módulo, lido pelos componentes com
// useSyncExternalStore (ver lib/useProgresso.ts).
import { supabaseBrowser } from "@/lib/supabase/client";
import {
  apagarLocal,
  avanca,
  chaveAuto,
  chaveManual,
  gravarLocal,
  lerLocal,
  type Ponto,
} from "@/lib/marcador";

export type Estado = {
  carregado: boolean; // já sabemos de onde ler o progresso?
  usuarioId: string | null; // null = visitante (usa o navegador)
  manual: Ponto | null; // marcador colocado pela pessoa
  auto: Ponto | null; // ponto mais avançado já lido
};

// constante estável: useSyncExternalStore exige o mesmo objeto enquanto nada mudou
export const ESTADO_INICIAL: Estado = { carregado: false, usuarioId: null, manual: null, auto: null };

type Tipo = "manual" | "auto";

const estados = new Map<string, Estado>();
const carregamentos = new Map<string, Promise<void>>();
const ouvintes = new Set<() => void>();

export function assinar(aviso: () => void): () => void {
  ouvintes.add(aviso);
  return () => {
    ouvintes.delete(aviso);
  };
}

export function obterEstado(livroId: string): Estado {
  return estados.get(livroId) ?? ESTADO_INICIAL;
}

function definir(livroId: string, parcial: Partial<Estado>): void {
  estados.set(livroId, { ...obterEstado(livroId), ...parcial });
  ouvintes.forEach((aviso) => aviso());
}

export function garantirCarregado(livroId: string): Promise<void> {
  let carregamento = carregamentos.get(livroId);
  if (!carregamento) {
    carregamento = carregar(livroId);
    carregamentos.set(livroId, carregamento);
  }
  return carregamento;
}

async function carregar(livroId: string): Promise<void> {
  try {
    const supabase = supabaseBrowser();
    const { data } = await supabase.auth.getSession();
    const usuarioId = data.session?.user.id ?? null;

    if (usuarioId) {
      // a regra de segurança (RLS) do banco já filtra: só voltam as linhas desta conta
      const { data: linhas, error } = await supabase
        .from("marcadores")
        .select("tipo, capitulo, paragrafo, trecho")
        .eq("livro_id", livroId);
      if (error) throw error;

      let manual: Ponto | null = null;
      let auto: Ponto | null = null;
      for (const linha of linhas ?? []) {
        const ponto: Ponto = {
          capitulo: linha.capitulo,
          paragrafo: linha.paragrafo,
          trecho: linha.trecho ?? "",
        };
        if (linha.tipo === "manual") manual = ponto;
        else if (linha.tipo === "auto") auto = ponto;
      }
      definir(livroId, { carregado: true, usuarioId, manual, auto });
      return;
    }
  } catch (erro) {
    console.warn(
      "[Scriptorium] Não foi possível ler o progresso no banco; usando o navegador. " +
        "Confira se a migração 0002_marcadores.sql foi rodada no Supabase.",
      erro
    );
  }

  // visitante sem login (ou banco indisponível): usa o navegador
  definir(livroId, {
    carregado: true,
    usuarioId: null,
    manual: lerLocal(chaveManual(livroId)),
    auto: lerLocal(chaveAuto(livroId)),
  });
}

// Grava (ponto) ou apaga (null) no lugar certo: banco se logado, navegador se não.
async function persistir(livroId: string, tipo: Tipo, ponto: Ponto | null): Promise<void> {
  const { usuarioId } = obterEstado(livroId);
  const chave = tipo === "manual" ? chaveManual(livroId) : chaveAuto(livroId);

  if (!usuarioId) {
    if (ponto) gravarLocal(chave, ponto);
    else apagarLocal(chave);
    return;
  }

  try {
    const supabase = supabaseBrowser();
    if (ponto) {
      const { error } = await supabase.from("marcadores").upsert(
        {
          usuario_id: usuarioId,
          livro_id: livroId,
          tipo,
          capitulo: ponto.capitulo,
          paragrafo: ponto.paragrafo,
          trecho: ponto.trecho,
          atualizado_em: new Date().toISOString(),
        },
        { onConflict: "usuario_id,livro_id,tipo" }
      );
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from("marcadores")
        .delete()
        .eq("usuario_id", usuarioId)
        .eq("livro_id", livroId)
        .eq("tipo", tipo);
      if (error) throw error;
    }
  } catch (erro) {
    console.error("[Scriptorium] Não foi possível salvar o progresso no banco:", erro);
  }
}

export async function salvarManual(livroId: string, ponto: Ponto): Promise<void> {
  await garantirCarregado(livroId);
  definir(livroId, { manual: ponto });
  await persistir(livroId, "manual", ponto);
}

export async function removerManual(livroId: string): Promise<void> {
  await garantirCarregado(livroId);
  definir(livroId, { manual: null });
  await persistir(livroId, "manual", null);
}

// Só grava se o ponto for mais avançado que o já salvo.
export async function salvarAuto(livroId: string, ponto: Ponto): Promise<void> {
  await garantirCarregado(livroId);
  if (!avanca(ponto, obterEstado(livroId).auto)) return;
  definir(livroId, { auto: ponto });
  await persistir(livroId, "auto", ponto);
}

export async function limparProgresso(livroId: string): Promise<void> {
  await garantirCarregado(livroId);
  definir(livroId, { manual: null, auto: null });
  await Promise.all([persistir(livroId, "manual", null), persistir(livroId, "auto", null)]);
}
