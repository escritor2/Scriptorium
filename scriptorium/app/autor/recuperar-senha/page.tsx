"use client";
// Passo 6: recuperar senha. O Supabase manda o e-mail com link para
// /autor/nova-senha. ATENÇÃO: o middleware precisa deixar esta rota e
// /autor/nova-senha abertas para visitante (ver EDICOES-EM-ARQUIVOS-EXISTENTES.md),
// e a URL de retorno precisa estar liberada no painel do Supabase
// (Authentication > URL Configuration > Redirect URLs).
import { useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase/client";

export default function RecuperarSenha() {
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setMensagem("");
    setErro("");
    const sb = supabaseBrowser();
    const { error } = await sb.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin + "/autor/nova-senha",
    });
    if (error) setErro("Não foi possível enviar: " + error.message);
    else
      setMensagem(
        "Se esse e-mail tiver conta, o link de recuperação já está a caminho. Confira a caixa de entrada e o spam."
      );
    setEnviando(false);
  }

  return (
    <section className="mx-auto max-w-sm px-6 py-24">
      <h1 className="font-title mb-8 text-center text-xl tracking-[0.3em] text-[#e6c98a]">
        RECUPERAR SENHA
      </h1>
      <form
        onSubmit={enviar}
        className="flex flex-col gap-4 rounded-lg border border-[#c9a86a]/30 bg-[#141b2e]/70 p-6"
      >
        <label className="font-title text-[0.65rem] tracking-[0.25em] text-[#c9a86a]">E-MAIL</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="rounded border border-[#c9a86a]/40 bg-[#0b1020] px-3 py-2 text-[#e8e3d8] outline-none focus:border-[#e6c98a]"
        />
        {erro && <p className="text-sm text-red-400">{erro}</p>}
        {mensagem && <p className="text-sm text-emerald-400">{mensagem}</p>}
        <button disabled={enviando} className="placa mt-2">
          {enviando ? "ENVIANDO..." : "ENVIAR LINK DE RECUPERAÇÃO"}
        </button>
        <p className="text-center text-sm text-[#c9a86a]/70">
          Lembrou a senha?{" "}
          <Link href="/autor/login" className="text-[#e6c98a] underline">
            Entrar
          </Link>
        </p>
      </form>
    </section>
  );
}
