// Funções puras do progresso de leitura (sem React e sem banco).
// Um "ponto" diz em qual capítulo e parágrafo a pessoa está/parou.

export type Ponto = {
  capitulo: number;
  paragrafo: number;
  // início do texto do parágrafo: permite reencontrar o ponto
  // se o autor editar o capítulo e os parágrafos mudarem de posição
  trecho: string;
};

export const TRECHO_TAM = 60;

// Chaves do localStorage, usadas só por quem NÃO está logado
export const chaveManual = (livroId: string) => "scriptorium:marcador:" + livroId;
export const chaveAuto = (livroId: string) => "scriptorium:progresso:" + livroId;

export function parsePonto(bruto: string | null): Ponto | null {
  if (!bruto) return null;
  try {
    const p = JSON.parse(bruto);
    if (typeof p?.capitulo !== "number" || typeof p?.paragrafo !== "number") return null;
    return {
      capitulo: p.capitulo,
      paragrafo: p.paragrafo,
      trecho: typeof p.trecho === "string" ? p.trecho : "",
    };
  } catch {
    return null;
  }
}

// Todo acesso ao localStorage é protegido: ele pode estar bloqueado (aba anônima etc).
export function lerLocal(chave: string): Ponto | null {
  try {
    return parsePonto(window.localStorage.getItem(chave));
  } catch {
    return null;
  }
}

export function gravarLocal(chave: string, ponto: Ponto): void {
  try {
    window.localStorage.setItem(chave, JSON.stringify(ponto));
  } catch {
    // sem localStorage: o ponto simplesmente não é salvo
  }
}

export function apagarLocal(chave: string): void {
  try {
    window.localStorage.removeItem(chave);
  } catch {
    // idem
  }
}

// O progresso automático só AVANÇA: voltar ao capítulo 1 para conferir
// um nome não pode apagar o fato de que a pessoa já leu até o capítulo 8.
export function avanca(novo: Ponto, atual: Ponto | null): boolean {
  if (!atual) return true;
  if (novo.capitulo !== atual.capitulo) return novo.capitulo > atual.capitulo;
  return novo.paragrafo > atual.paragrafo;
}

// Descobre em qual parágrafo o ponto está AGORA. Primeiro confere a posição
// salva; se o texto naquela posição não bate mais (capítulo foi editado), procura
// o parágrafo pelo trecho; se não achar, usa a posição salva limitada ao tamanho.
export function resolverParagrafo(ponto: Ponto, paragrafos: string[]): number | null {
  if (paragrafos.length === 0) return null;
  const { paragrafo, trecho } = ponto;
  if (!trecho) return Math.min(paragrafo, paragrafos.length - 1);
  if (paragrafos[paragrafo]?.startsWith(trecho)) return paragrafo;
  const achado = paragrafos.findIndex((p) => p.startsWith(trecho));
  if (achado !== -1) return achado;
  return Math.min(paragrafo, paragrafos.length - 1);
}
