"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Capitulo } from "@/lib/types";

export default function FormCapitulo({ capitulo }: { capitulo: Capitulo }) {
  const router = useRouter();
  const taRef = useRef<HTMLTextAreaElement | null>(null);
  const [titulo, setTitulo] = useState(capitulo.titulo);
  const [conteudo, setConteudo] = useState(capitulo.conteudo);
  const [salvando, setSalvando] = useState(false);
  const [apagando, setApagando] = useState(false);
  const [erro, setErro] = useState("");
  const [status, setStatus] = useState<"rascunho" | "publicado">(capitulo.status ?? "publicado");
  const [publicadoEm, setPublicadoEm] = useState(capitulo.publicado_em ? new Date(new Date(capitulo.publicado_em).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");

  // rascunho automático no navegador
  useEffect(() => {
    const rasc = localStorage.getItem("rascunho-" + capitulo.id);
    if (rasc) setConteudo(rasc);
  }, [capitulo.id]);
  useEffect(() => {
    localStorage.setItem("rascunho-" + capitulo.id, conteudo);
  }, [conteudo, capitulo.id]);

  function envolver(prefixo: string, sufixo: string) {
    const ta = taRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const sel = conteudo.slice(start, end);
    const novo = conteudo.slice(0, start) + prefixo + sel + sufixo + conteudo.slice(end);
    setConteudo(novo);
    requestAnimationFrame(() => {
      ta.focus();
      ta.selectionStart = start + prefixo.length;
      ta.selectionEnd = end + prefixo.length;
    });
  }

  function inserirSeparador() {
    const ta = taRef.current;
    const pos = ta ? ta.selectionStart : conteudo.length;
    const sep = "\n\n* * *\n\n";
    setConteudo(conteudo.slice(0, pos) + sep + conteudo.slice(pos));
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setErro("");
    const res = await fetch("/api/autor/capitulos/" + capitulo.id, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ titulo, conteudo, status, publicado_em: publicadoEm ? new Date(publicadoEm).toISOString() : null }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setErro(data?.erro ?? "Erro ao salvar o capítulo.");
      setSalvando(false);
      return;
    }
    localStorage.removeItem("rascunho-" + capitulo.id);
    router.push("/autor/livro/" + capitulo.livro_id + "/editar");
    router.refresh();
  }

  async function apagar() {
    if (!confirm("Tem certeza que quer apagar este capítulo? Essa ação não pode ser desfeita.")) return;
    setApagando(true);
    const res = await fetch("/api/autor/capitulos/" + capitulo.id, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setErro(data?.erro ?? "Erro ao apagar o capítulo.");
      setApagando(false);
      return;
    }
    router.push("/autor/livro/" + capitulo.livro_id + "/editar");
    router.refresh();
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-4 rounded-lg border border-[#c9a86a]/30 bg-[#141b2e]/70 p-6">
      <label className="font-title text-[0.65rem] tracking-[0.25em] text-[#c9a86a]">TÍTULO DO CAPÍTULO *</label>
      <input
        value={titulo}
        onChange={(e) => setTitulo(e.target.value)}
        required
        className="rounded border border-[#c9a86a]/40 bg-[#0b1020] px-3 py-2 text-[#e8e3d8] outline-none focus:border-[#e6c98a]"
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => envolver("**", "**")} className="placa placa-escura">NEGRITO</button>
        <button type="button" onClick={() => envolver("*", "*")} className="placa placa-escura">ITÁLICO</button>
        <button type="button" onClick={inserirSeparador} className="placa placa-escura">SEPARADOR DE CENA</button>
      </div>
      <label className="font-title text-[0.65rem] tracking-[0.25em] text-[#c9a86a]">TEXTO DO CAPÍTULO *</label>
      <textarea
        ref={taRef}
        value={conteudo}
        onChange={(e) => setConteudo(e.target.value)}
        required
        rows={16}
        className="rounded border border-[#c9a86a]/40 bg-[#0b1020] px-3 py-2 text-[#e8e3d8] outline-none focus:border-[#e6c98a]"
      />
      <p className="text-xs text-[#c9a86a]/50">{conteudo.length.toLocaleString("pt-BR")} caracteres</p>
      <label className="font-title text-[0.65rem] tracking-[0.25em] text-[#c9a86a]">PUBLICAÇÃO</label>
      <select value={status} onChange={(e) => setStatus(e.target.value as "rascunho" | "publicado")} className="rounded border border-[#c9a86a]/40 bg-[#0b1020] px-3 py-2 text-[#e8e3d8] outline-none">
        <option value="publicado">Publicado</option>
        <option value="rascunho">Rascunho (só você vê)</option>
      </select>
      {status === "publicado" && (<>
        <label className="font-title text-[0.65rem] tracking-[0.25em] text-[#c9a86a]">LIBERAR EM (vazio = agora; data futura = agendado)</label>
        <input type="datetime-local" value={publicadoEm} onChange={(e) => setPublicadoEm(e.target.value)} className="rounded border border-[#c9a86a]/40 bg-[#0b1020] px-3 py-2 text-[#e8e3d8] outline-none" />
      </>)}
      {erro && <p className="text-sm text-red-400">{erro}</p>}
      <div className="flex flex-wrap gap-3">
        <button className="placa" disabled={salvando || apagando}>
          {salvando ? "SALVANDO..." : "SALVAR CAPÍTULO"}
        </button>
        <button type="button" onClick={apagar} disabled={salvando || apagando}
          className="placa placa-escura !border-red-400/40 !text-red-400">
          {apagando ? "APAGANDO..." : "APAGAR CAPÍTULO"}
        </button>
        <Link href={"/autor/livro/" + capitulo.livro_id + "/editar"} className="placa placa-escura">
          CANCELAR
        </Link>
      </div>
    </form>
  );
}
