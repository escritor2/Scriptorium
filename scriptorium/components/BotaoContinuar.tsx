"use client";
import Link from "next/link";
import { limparProgresso } from "@/lib/progresso";
import { useProgresso } from "@/lib/useProgresso";

export default function BotaoContinuar({ livroId, numeros }: { livroId: string; numeros: number[] }) {
  const { manual, auto } = useProgresso(livroId);

  // o marcador manual vale mais que o progresso automático
  const destino = manual ?? auto;

  // ignora ponto de capítulo que não existe mais (ex: foi apagado)
  if (!destino || !numeros.includes(destino.capitulo)) return null;

  return (
    <div className="mt-8 flex flex-wrap items-center gap-4">
      <Link
        href={"/livro/" + livroId + "/capitulo/" + destino.capitulo + "?continuar=1"}
        className="placa"
      >
        {manual ? "CONTINUAR DE ONDE PAREI" : "CONTINUAR A LEITURA"} · CAP. {destino.capitulo}
      </Link>
      <button
        type="button"
        onClick={() => void limparProgresso(livroId)}
        className="text-xs text-[#c9a86a]/70 underline hover:text-[#e6c98a]"
      >
        Limpar progresso
      </button>
    </div>
  );
}
