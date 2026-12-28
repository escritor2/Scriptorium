"use client";
// Ligar a conta do Meu Acervo: a pessoa gera o código lá e confirma
// aqui, logada. Nenhuma senha viaja entre os apps.
import { useState } from "react";
import Link from "next/link";

export default function VincularAcervo() {
  const [codigo, setCodigo] = useState("");
  const [estado, setEstado] = useState<"idle" | "enviando" | "ok" | "erro">("idle");
  const [mensagem, setMensagem] = useState("");

  async function confirmar(e: React.FormEvent) {
    e.preventDefault();
    setEstado("enviando");
    setMensagem("");
    const res = await fetch("/api/acervo/vinculo/confirmar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ codigo }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok) {
      setEstado("ok");
      setMensagem("Conta ligada! Volte ao Meu Acervo: estante, progresso, comentários e avaliações passam a valer nos dois apps.");
    } else {
      setEstado("erro");
      setMensagem(data?.erro ?? "Não foi possível confirmar. Confira o código e tente de novo.");
    }
  }

  return (
    <section className="mx-auto max-w-sm px-6 py-24">
      <h1 className="font-title mb-4 text-center text-xl tracking-[0.3em] text-[#e6c98a]">
        LIGAR MEU ACERVO
      </h1>
      <p className="mb-8 text-center text-sm leading-relaxed text-[#c9a86a]/80">
        No Meu Acervo, abra as configurações e gere o código de ligação.
        Depois digite o código aqui, logado na sua conta do Scriptorium.
      </p>
      <form
        onSubmit={confirmar}
        className="flex flex-col gap-4 rounded-lg border border-[#c9a86a]/30 bg-[#141b2e]/70 p-6"
      >
        <label className="font-title text-[0.65rem] tracking-[0.25em] text-[#c9a86a]">
          CÓDIGO DO MEU ACERVO
        </label>
        <input
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.toUpperCase())}
          required
          placeholder="XXXX-XXXX"
          autoComplete="off"
          className="rounded border border-[#c9a86a]/40 bg-[#0b1020] px-3 py-2 text-center font-mono tracking-[0.3em] text-[#e8e3d8] outline-none focus:border-[#e6c98a]"
        />
        {mensagem && (
          <p className={estado === "ok" ? "text-sm text-emerald-400" : "text-sm text-red-400"}>
            {mensagem}
          </p>
        )}
        <button disabled={estado === "enviando"} className="placa mt-2">
          {estado === "enviando" ? "CONFIRMANDO..." : "CONFIRMAR LIGAÇÃO"}
        </button>
        <p className="text-center text-sm text-[#c9a86a]/70">
          <Link href="/autor/painel" className="underline hover:text-[#e6c98a]">
            Voltar ao painel
          </Link>
        </p>
      </form>
    </section>
  );
}
