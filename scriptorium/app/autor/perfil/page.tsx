"use client";
// Passo 6: editar perfil (nome público e bio). A RLS de perfis_autor
// já garante que cada pessoa só edita o próprio perfil.
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase/client";

export default function EditarPerfil() {
  const [nome, setNome] = useState("");
  const [bio, setBio] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    const sb = supabaseBrowser();
    sb.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) {
        setCarregando(false);
        return;
      }
      const { data } = await sb
        .from("perfis_autor")
        .select("nome, bio")
        .eq("id", user.id)
        .maybeSingle();
      setNome(data?.nome ?? "");
      setBio(data?.bio ?? "");
      setCarregando(false);
    });
  }, []);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setMensagem("");
    setErro("");
    const sb = supabaseBrowser();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) {
      setErro("Sessão expirada. Entre de novo.");
      setSalvando(false);
      return;
    }
    const { error } = await sb
      .from("perfis_autor")
      .update({ nome: nome.trim(), bio: bio.trim() || null })
      .eq("id", user.id);
    if (error) setErro("Falha ao salvar: " + error.message);
    else setMensagem("Perfil salvo.");
    setSalvando(false);
  }

  if (carregando) return <p className="p-10 text-center text-[#c9a86a]">Carregando…</p>;

  return (
    <section className="mx-auto max-w-md px-6 py-16">
      <h1 className="font-title mb-8 text-2xl tracking-[0.2em] text-[#e6c98a]">MEU PERFIL</h1>
      <form
        onSubmit={salvar}
        className="flex flex-col gap-4 rounded-lg border border-[#c9a86a]/30 bg-[#141b2e]/70 p-6"
      >
        <label className="font-title text-[0.65rem] tracking-[0.25em] text-[#c9a86a]">
          NOME PÚBLICO *
        </label>
        <input
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          required
          maxLength={80}
          className="rounded border border-[#c9a86a]/40 bg-[#0b1020] px-3 py-2 text-[#e8e3d8] outline-none focus:border-[#e6c98a]"
        />
        <label className="font-title text-[0.65rem] tracking-[0.25em] text-[#c9a86a]">BIO</label>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          rows={5}
          maxLength={1000}
          placeholder="Conte um pouco sobre você e suas histórias…"
          className="rounded border border-[#c9a86a]/40 bg-[#0b1020] px-3 py-2 text-[#e8e3d8] outline-none focus:border-[#e6c98a]"
        />
        {erro && <p className="text-sm text-red-400">{erro}</p>}
        {mensagem && <p className="text-sm text-emerald-400">{mensagem}</p>}
        <button disabled={salvando} className="placa mt-2">
          {salvando ? "SALVANDO..." : "SALVAR PERFIL"}
        </button>
        <p className="text-center text-sm text-[#c9a86a]/70">
          <Link href="/autor/vincular-acervo" className="underline hover:text-[#e6c98a]">
            Ligar conta do Meu Acervo
          </Link>{" "}
          ·{" "}
          <Link href="/autor/painel" className="underline hover:text-[#e6c98a]">
            Voltar ao painel
          </Link>
        </p>
      </form>
    </section>
  );
}
