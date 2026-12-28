// lib/acervoDb.ts — acesso a banco da API do Acervo (só servidor).
//
// Usa a service role porque as rotas de escrita gravam em nome do
// usuario_id já ligado (a RLS bloquearia um cliente anônimo) e porque
// vínculo/tombstones não têm policy pública. A proteção da porta é a
// chave X-Acervo-Key (lib/acervo.ts): sem ela, nenhuma rota responde.
// Cliente criado sob demanda para o import não quebrar build/teste
// quando as variáveis ainda não existem.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { chaveConfigurada, chaveValida } from "@/lib/acervo";

let cliente: SupabaseClient | null = null;

export function acervoDb(): SupabaseClient {
  if (cliente) return cliente;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) {
    throw new Error(
      "Faltam NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY no servidor."
    );
  }
  cliente = createClient(url, service, { auth: { persistSession: false } });
  return cliente;
}

// Porta padrão das rotas servidor-servidor. Retorna a resposta de erro
// pronta, ou null se pode seguir.
export function barrarSemChave(req: Request): NextResponse | null {
  if (!chaveConfigurada()) {
    return NextResponse.json(
      { erro: "API do Acervo desligada: ACERVO_API_KEY não definida no servidor." },
      { status: 503 }
    );
  }
  if (!chaveValida(req)) {
    return NextResponse.json({ erro: "Chave de integração inválida." }, { status: 401 });
  }
  return null;
}

export function erroJson(mensagem: string, status = 400): NextResponse {
  return NextResponse.json({ erro: mensagem }, { status });
}

export async function lerJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const corpo = await req.json();
    return corpo && typeof corpo === "object" ? (corpo as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

// Usuário ligado precisa existir como perfil; livro precisa existir.
// Retorna mensagem de erro ou null.
export async function conferirUsuarioELivro(
  db: SupabaseClient,
  usuarioId: string,
  livroId: string
): Promise<string | null> {
  const [{ data: perfil }, { data: livro }] = await Promise.all([
    db.from("perfis_autor").select("id").eq("id", usuarioId).maybeSingle(),
    db.from("livros").select("id").eq("id", livroId).maybeSingle(),
  ]);
  if (!perfil) return "usuario_id não encontrado no Scriptorium (conta ligada?).";
  if (!livro) return "livro_id não encontrado no Scriptorium.";
  return null;
}
