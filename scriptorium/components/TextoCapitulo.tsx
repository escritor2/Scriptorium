"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import { TRECHO_TAM, resolverParagrafo } from "@/lib/marcador";
import { removerManual, salvarAuto, salvarManual } from "@/lib/progresso";
import { useProgresso } from "@/lib/useProgresso";

type Props = {
  livroId: string;
  numero: number;
  paragrafos: string[];
  autoRolar?: boolean; // true quando a pessoa chegou pelo botão "Continuar"
};

export default function TextoCapitulo({ livroId, numero, paragrafos, autoRolar }: Props) {
  const { carregado, manual, auto } = useProgresso(livroId);
  const refs = useRef<(HTMLParagraphElement | null)[]>([]);
  const jaRolou = useRef(false);

  // parágrafo com o marcador manual, se ele estiver neste capítulo
  const marcado = useMemo(
    () => (manual && manual.capitulo === numero ? resolverParagrafo(manual, paragrafos) : null),
    [manual, numero, paragrafos]
  );

  // o ponto de retomada é o marcador manual; se não houver, o progresso automático
  const destino = manual ?? auto;
  const destinoNoutroCapitulo = destino && destino.capitulo !== numero ? destino : null;
  const alvoRolagem = useMemo(
    () => (destino && destino.capitulo === numero ? resolverParagrafo(destino, paragrafos) : null),
    [destino, numero, paragrafos]
  );

  // chegou pelo "Continuar": rola até o ponto de retomada (uma vez só)
  useEffect(() => {
    if (!autoRolar || alvoRolagem === null || jaRolou.current) return;
    jaRolou.current = true;
    requestAnimationFrame(() => {
      refs.current[alvoRolagem]?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }, [autoRolar, alvoRolagem]);

  // progresso automático: lembra até onde a pessoa já leu neste capítulo
  useEffect(() => {
    if (!carregado || paragrafos.length === 0) return;

    let maisLonge = -1;
    let temporizador: ReturnType<typeof setTimeout> | undefined;

    const enviar = () => {
      if (maisLonge < 0) return;
      const i = maisLonge;
      maisLonge = -1;
      void salvarAuto(livroId, {
        capitulo: numero,
        paragrafo: i,
        trecho: paragrafos[i].slice(0, TRECHO_TAM),
      });
    };

    // um parágrafo conta como lido quando chega à parte de cima da tela
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (!e.isIntersecting) continue;
          const i = Number((e.target as HTMLElement).dataset.indice);
          if (i > maisLonge) maisLonge = i;
        }
        clearTimeout(temporizador);
        temporizador = setTimeout(enviar, 1500); // espera a pessoa parar de rolar
      },
      { rootMargin: "0px 0px -40% 0px" }
    );
    refs.current.forEach((el) => el && observador.observe(el));

    return () => {
      observador.disconnect();
      clearTimeout(temporizador);
      enviar(); // ao sair do capítulo, salva o que faltava
    };
  }, [carregado, livroId, numero, paragrafos]);

  function alternar(i: number) {
    if (marcado === i) {
      void removerManual(livroId);
      return;
    }
    // um livro tem um marcador manual só: marcar aqui move o marcador de onde estava
    void salvarManual(livroId, {
      capitulo: numero,
      paragrafo: i,
      trecho: paragrafos[i].slice(0, TRECHO_TAM),
    });
  }

  return (
    <div className="mt-10">
      {marcado !== null && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded border border-[#e6c98a]/40 bg-[#e6c98a]/10 px-4 py-3 text-sm text-[#e6c98a]">
          <span>Você deixou um marcador neste capítulo.</span>
          <button
            type="button"
            onClick={() => refs.current[marcado]?.scrollIntoView({ behavior: "smooth", block: "center" })}
            className="font-title text-xs tracking-[0.2em] underline"
          >
            IR AO MARCADOR
          </button>
        </div>
      )}
      {destinoNoutroCapitulo && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded border border-[#c9a86a]/30 bg-[#141b2e]/70 px-4 py-3 text-sm text-[#c9a86a]">
          <span>
            {manual
              ? "Seu marcador deste livro está no capítulo " + destinoNoutroCapitulo.capitulo + "."
              : "Você já leu até o capítulo " + destinoNoutroCapitulo.capitulo + "."}
          </span>
          <Link
            href={"/livro/" + livroId + "/capitulo/" + destinoNoutroCapitulo.capitulo + "?continuar=1"}
            className="font-title text-xs tracking-[0.2em] text-[#e6c98a] underline"
          >
            CONTINUAR DE LÁ
          </Link>
        </div>
      )}

      {paragrafos.map((p, i) => {
        const ativo = marcado === i;
        return (
          <div key={i} className="group relative">
            <button
              type="button"
              onClick={() => alternar(i)}
              aria-pressed={ativo}
              aria-label={ativo ? "Remover marcador" : "Marcar que parei aqui"}
              title={ativo ? "Remover marcador" : "Marcar que parei aqui"}
              className={
                "absolute -left-7 top-1 z-10 flex h-6 w-6 items-center justify-center text-[#e6c98a] transition sm:-left-9 " +
                (ativo ? "opacity-100" : "opacity-30 hover:opacity-100 group-hover:opacity-70")
              }
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill={ativo ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              >
                <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z" />
              </svg>
            </button>
            <p
              ref={(el) => {
                refs.current[i] = el;
              }}
              data-indice={i}
              className={
                "mb-6 text-justify text-lg leading-8 text-[#e8e3d8]/95 [hyphens:auto] sm:text-xl sm:leading-9 " +
                (i === 0
                  ? "first-letter:font-title first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-6xl first-letter:leading-[0.8] first-letter:text-[#e6c98a] "
                  : "") +
                (p.startsWith("—") ? "italic pl-6 text-[#e8e3d8]/90 " : "") +
                (ativo ? " rounded-sm bg-[#e6c98a]/10 ring-1 ring-[#e6c98a]/30" : "")
              }
            >
              {p}
            </p>
          </div>
        );
      })}
    </div>
  );
}
