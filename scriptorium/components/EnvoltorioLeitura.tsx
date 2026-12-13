"use client";
import { useEffect, useState } from "react";

const TAMANHOS = [16, 18, 20, 22, 24];

export default function EnvoltorioLeitura({ children }: { children: React.ReactNode }) {
  const [tamanho, setTamanho] = useState(20);
  const [tema, setTema] = useState<"noite" | "sepia" | "claro">("noite");

  useEffect(() => {
    const t = localStorage.getItem("scriptorium-tema") as any;
    const s = localStorage.getItem("scriptorium-fonte");
    if (t) setTema(t);
    if (s) setTamanho(Number(s));
  }, []);

  useEffect(() => { localStorage.setItem("scriptorium-tema", tema); }, [tema]);
  useEffect(() => { localStorage.setItem("scriptorium-fonte", String(tamanho)); }, [tamanho]);

  const fundo = tema === "sepia" ? "bg-[#f4ecd8] text-[#3a2f1a]" : tema === "claro" ? "bg-[#faf7f0] text-[#2a2418]" : "bg-[#0d1428] text-[#e8e3d8]";
  return (
    <div className={fundo} style={{ fontSize: tamanho + "px" }}>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="flex gap-1">
          {TAMANHOS.map((t) => (
            <button key={t} onClick={() => setTamanho(t)} className={"rounded border px-2 py-1 text-xs " + (tamanho === t ? "border-[#e6c98a] text-[#e6c98a]" : "border-[#c9a86a]/40 text-[#c9a86a]")}>A{t}</button>
          ))}
        </div>
        <div className="flex gap-1">
          {(["noite","sepia","claro"] as const).map((th) => (
            <button key={th} onClick={() => setTema(th)} className={"rounded border px-2 py-1 text-xs " + (tema === th ? "border-[#e6c98a] text-[#e6c98a]" : "border-[#c9a86a]/40 text-[#c9a86a]")}>
              {th === "noite" ? "Noturno" : th === "sepia" ? "Sépia" : "Claro"}
            </button>
          ))}
        </div>
      </div>
      {children}
    </div>
  );
}