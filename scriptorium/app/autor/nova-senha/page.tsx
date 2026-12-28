"use client";
// Destino do link de recuperação: o Supabase cria a sessão a partir do
// link e aqui a pessoa define a senha nova.
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase/client";

export default function NovaSenha() {
  const router = useRouter();
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    if (senha.length < 6) {
      setErro("A senha precisa de pelo menos 6 caracteres.");
      return;
    }
    if (senha !== confirmacao) {
      setErro("As senhas não conferem.");
      return;
    }
    setSalvando(true);
    const sb = supabaseBrowser();
    const { error } = await sb.auth.updateUser({ password: senha });
    if (error) {
      setErro(
        "Não foi possível trocar a senha (o link pode ter expirado): " + error.message
      );
      setSalvando(false);
      return;
    }
    router.push("/autor/painel");
    router.refresh();
  }

  const campo =
    "rounded border border-[#c9a86a]/40 bg-[#0b1020] px-3 py-2 text-[#e8e3d8] outline-none focus:border-[#e6c98a]";

  return (
    <section className="mx-auto max-w-sm px-6 py-24">
      <h1 className="font-title mb-8 text-center text-xl tracking-[0.3em] text-[#e6c98a]">
        NOVA SENHA
      </h1>
      <form
        onSubmit={salvar}
        className="flex flex-col gap-4 rounded-lg border border-[#c9a86a]/30 bg-[#141b2e]/70 p-6"
      >
        <label className="font-title text-[0.65rem] tracking-[0.25em] text-[#c9a86a]">
          SENHA NOVA
        </label>
        <input
          type="password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          required
          className={campo}
        />
        <label className="font-title text-[0.65rem] tracking-[0.25em] text-[#c9a86a]">
          CONFIRME A SENHA
        </label>
        <input
          type="password"
          value={confirmacao}
          onChange={(e) => setConfirmacao(e.target.value)}
          required
          className={campo}
        />
        {erro && <p className="text-sm text-red-400">{erro}</p>}
        <button disabled={salvando} className="placa mt-2">
          {salvando ? "SALVANDO..." : "DEFINIR SENHA NOVA"}
        </button>
        <p className="text-center text-sm text-[#c9a86a]/70">
          Link expirado?{" "}
          <Link href="/autor/recuperar-senha" className="text-[#e6c98a] underline">
            Pedir outro
          </Link>
        </p>
      </form>
    </section>
  );
}
