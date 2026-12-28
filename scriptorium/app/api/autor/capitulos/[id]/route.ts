import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { autorLogado } from "@/lib/auth";

export async function PATCH(req: Request) {
  const autor = await autorLogado();
  if (!autor) return NextResponse.json({ erro: "Sem sessão." }, { status: 401 });

  const id = req.url.split("/api/autor/capitulos/")[1].split("?")[0];
  const { titulo, conteudo, status: corpoStatus, publicado_em: publicadoEmBruto } = await req.json();

  if (!titulo || !conteudo) {
    return NextResponse.json({ erro: "Preencha título e conteúdo." }, { status: 400 });
  }

  const status = corpoStatus === "rascunho" ? "rascunho" : "publicado";
  let publicado_em: string | null = null;
  if (typeof publicadoEmBruto === "string" && publicadoEmBruto) {
    const t = new Date(publicadoEmBruto).getTime();
    if (!Number.isFinite(t)) return NextResponse.json({ erro: "Data de publicação inválida." }, { status: 400 });
    publicado_em = new Date(t).toISOString();
  } else if (status === "publicado") publicado_em = new Date().toISOString();
  // client autenticado: a policy "capitulos: dono do livro edita" já bloqueia
  // no banco qualquer tentativa de editar capítulo de livro que não é seu
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from("capitulos")
    .update({ titulo, conteudo, status, publicado_em })
    .eq("id", id)
    .select()
    .single();

  if (error || !data) {
    return NextResponse.json(
      { erro: error?.message ?? "Capítulo não encontrado ou você não é o autor do livro dele." },
      { status: error ? 500 : 403 }
    );
  }
  return NextResponse.json(data);
}

export async function DELETE(req: Request) {
  const autor = await autorLogado();
  if (!autor) return NextResponse.json({ erro: "Sem sessão." }, { status: 401 });

  const id = req.url.split("/api/autor/capitulos/")[1].split("?")[0];
  const supabase = await supabaseServer();
  const { error, count } = await supabase.from("capitulos").delete({ count: "exact" }).eq("id", id);

  if (error) return NextResponse.json({ erro: error.message }, { status: 500 });
  if (!count) return NextResponse.json({ erro: "Capítulo não encontrado ou você não é o autor do livro dele." }, { status: 403 });
  return NextResponse.json({ ok: true });
}
