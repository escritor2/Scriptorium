"use client";
import { useEffect, useSyncExternalStore } from "react";
import { ESTADO_INICIAL, assinar, garantirCarregado, obterEstado, type Estado } from "@/lib/progresso";

// Devolve o progresso do livro. No servidor (e na primeira renderização no navegador)
// devolve o estado inicial vazio; assim que o progresso é carregado, a tela se atualiza.
export function useProgresso(livroId: string): Estado {
  const estado = useSyncExternalStore(
    assinar,
    () => obterEstado(livroId),
    () => ESTADO_INICIAL
  );

  useEffect(() => {
    void garantirCarregado(livroId);
  }, [livroId]);

  return estado;
}
