"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ORDENS, STATUS } from "@/lib/livros";

type Inicial = { busca?: string; genero?: string; status?: string; tag?: string; ordem?: string };

const rotulo = "font-title text-[0.65rem] tracking-[0.25em] text-[#c9a86a]";
const campo = "rounded border border-[#c9a86a]/40 bg-[#0b1020] px-3 py-2 text-[#e8e3d8] outline-none focus:border-[#e6c98a]";

export default function Filtros({ generos, inicial = {} }: { generos: string[]; inicial?: Inicial }) {
  const router = useRouter();
  const [busca, setBusca] = useState(inicial.busca ?? "");
  const [genero, setGenero] = useState(inicial.genero ?? "");
  const [status, setStatus] = useState(inicial.status ?? "");
  const [ordem, setOrdem] = useState(inicial.ordem ?? "recentes");

  function aplicar(e: React.FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams();
    if (busca.trim()) p.set("busca", busca.trim());
    if (genero) p.set("genero", genero);
    if (status) p.set("status", status);
    if (inicial.tag) p.set("tag", inicial.tag);
    if (ordem && ordem !== "recentes") p.set("ordem", ordem);
    router.push("/livros" + (p.size ? "?" + p.toString() : ""));
  }

  return (
    <form onSubmit={aplicar} className="mb-10 flex flex-col gap-3 self-start rounded-lg border border-[#c9a86a]/30 bg-[#141b2e]/70 p-5">
      <label className={rotulo}>BUSCA RÚNICA</label>
      <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Título ou autor..." className={campo} />

      <label className={rotulo}>GÊNERO</label>
      <select value={genero} onChange={(e) => setGenero(e.target.value)} className={campo}>
        <option value="">Todos</option>
        {generos.map((g) => (
          <option key={g} value={g}>{g}</option>
        ))}
      </select>

      <label className={rotulo}>STATUS</label>
      <select value={status} onChange={(e) => setStatus(e.target.value)} className={campo}>
        <option value="">Todos</option>
        {Object.entries(STATUS).map(([v, r]) => (
          <option key={v} value={v}>{r}</option>
        ))}
      </select>

      <label className={rotulo}>ORDENAR POR</label>
      <select value={ordem} onChange={(e) => setOrdem(e.target.value)} className={campo}>
        {Object.entries(ORDENS).map(([v, r]) => (
          <option key={v} value={v}>{r}</option>
        ))}
      </select>

      <button className="placa mt-2" type="submit">APLICAR</button>
      {(inicial.busca || inicial.genero || inicial.status || inicial.tag || inicial.ordem) && (
        <button type="button" onClick={() => router.push("/livros")} className="text-xs text-[#c9a86a]/70 underline hover:text-[#e6c98a]">
          Limpar filtros
        </button>
      )}
    </form>
  );
}
