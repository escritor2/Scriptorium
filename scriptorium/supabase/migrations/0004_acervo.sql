-- ============================================================
-- Scriptorium — mescla com o Meu Acervo (API do Acervo)
-- Rode DEPOIS de 0003, no SQL Editor do Supabase.
-- Idempotente: pode rodar de novo sem quebrar nada.
--
-- O que entra:
--  1. livros.atualizado_em + triggers que mantêm atualizado_em
--     (livros e capítulos) — alimenta /api/acervo/novidades.
--  2. acervo_removidos (tombstones): capítulo/livro despublicado
--     ou apagado vira registro para o Acervo marcar como removido
--     sem apagar anotações do leitor.
--  3. acervo_vinculos: ligação de contas por código (só o sha256).
--  4. comentarios.acervo_idempotencia: reenvio não duplica.
--  5. View livros_publicos ganha atualizado_em (no fim).
-- Tabelas novas sem policy pública: só a service role (rotas da
-- API com X-Acervo-Key) enxerga. RLS ligado = fechado p/ anon.
-- ============================================================

-- ------------------------------------------------------------
-- 1. atualizado_em confiável
-- ------------------------------------------------------------
alter table public.livros
  add column if not exists atualizado_em timestamptz not null default now();

create or replace function public.tocar_atualizado_em()
returns trigger
language plpgsql
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

drop trigger if exists livros_tocar_atualizado on public.livros;
create trigger livros_tocar_atualizado
  before update on public.livros
  for each row execute function public.tocar_atualizado_em();

drop trigger if exists capitulos_tocar_atualizado on public.capitulos;
create trigger capitulos_tocar_atualizado
  before update on public.capitulos
  for each row execute function public.tocar_atualizado_em();


-- ------------------------------------------------------------
-- 2. Tombstones de remoção/despublicação
--    livro_id/capitulo_id SEM foreign key de propósito: o registro
--    precisa sobreviver ao apagamento do livro/capítulo.
-- ------------------------------------------------------------
create table if not exists public.acervo_removidos (
  id uuid primary key default gen_random_uuid(),
  livro_id uuid not null,
  capitulo_id uuid,
  numero int,
  motivo text,
  removido_em timestamptz not null default now()
);
create index if not exists acervo_removidos_em_idx
  on public.acervo_removidos (removido_em);
alter table public.acervo_removidos enable row level security;
-- sem policies: só service role

create or replace function public.acervo_tombstone_capitulo()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    if old.status = 'publicado' then
      insert into public.acervo_removidos (livro_id, capitulo_id, numero, motivo)
      values (old.livro_id, old.id, old.numero, 'capitulo_apagado');
    end if;
    return old;
  end if;

  -- UPDATE: estava liberado e deixou de estar (rascunho, reagendado
  -- para o futuro ou publicado_em apagado) = despublicação.
  if old.status = 'publicado'
     and old.publicado_em is not null and old.publicado_em <= now()
     and (new.status <> 'publicado'
          or new.publicado_em is null
          or new.publicado_em > now()) then
    insert into public.acervo_removidos (livro_id, capitulo_id, numero, motivo)
    values (old.livro_id, old.id, old.numero, 'capitulo_despublicado');
  end if;
  return new;
end;
$$;

drop trigger if exists capitulos_acervo_tombstone on public.capitulos;
create trigger capitulos_acervo_tombstone
  after update or delete on public.capitulos
  for each row execute function public.acervo_tombstone_capitulo();

create or replace function public.acervo_tombstone_livro()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.acervo_removidos (livro_id, capitulo_id, numero, motivo)
  values (old.id, null, null, 'livro_apagado');
  return old;
end;
$$;

drop trigger if exists livros_acervo_tombstone on public.livros;
create trigger livros_acervo_tombstone
  after delete on public.livros
  for each row execute function public.acervo_tombstone_livro();


-- ------------------------------------------------------------
-- 3. Vínculo de contas por código (só hash, expira em 24h p/ consulta)
-- ------------------------------------------------------------
create table if not exists public.acervo_vinculos (
  codigo_hash text primary key check (codigo_hash ~ '^[a-f0-9]{64}$'),
  usuario_id uuid not null references public.perfis_autor (id) on delete cascade,
  confirmado_em timestamptz not null default now(),
  expira_em timestamptz not null default (now() + interval '24 hours')
);
alter table public.acervo_vinculos enable row level security;
-- sem policies: só service role


-- ------------------------------------------------------------
-- 4. Idempotência de comentário vindo do Acervo
-- ------------------------------------------------------------
alter table public.comentarios
  add column if not exists acervo_idempotencia text;
create unique index if not exists comentarios_acervo_idempotencia_idx
  on public.comentarios (acervo_idempotencia)
  where acervo_idempotencia is not null;


-- ------------------------------------------------------------
-- 5. View livros_publicos + atualizado_em (mesma view da 0003,
--    coluna nova no fim para não quebrar quem já lê)
-- ------------------------------------------------------------
drop view if exists public.livros_publicos;
create view public.livros_publicos as
select
  l.id, l.titulo, l.descricao, l.sinopse, l.genero, l.capa_url, l.criado_em,
  l.autor_id, l.status, l.tags,
  p.nome as autor_nome,
  coalesce(c.num_capitulos, 0)   as num_capitulos,
  coalesce(c.palavras, 0)        as palavras,
  c.ultimo_capitulo_em,
  coalesce(lt.total, 0)          as total_leituras,
  coalesce(lt.semana, 0)         as leituras_semana,
  coalesce(a.media, 0)::numeric(3,2) as media_estrelas,
  coalesce(a.qtd, 0)             as num_avaliacoes,
  l.atualizado_em
from public.livros l
left join public.perfis_autor p on p.id = l.autor_id
left join lateral (
  select count(*) as num_capitulos, sum(palavras) as palavras, max(publicado_em) as ultimo_capitulo_em
  from public.capitulos
  where livro_id = l.id and status = 'publicado' and publicado_em <= now()
) c on true
left join lateral (
  select count(distinct visitante) as total,
         count(distinct visitante) filter (where dia > current_date - 7) as semana
  from public.leituras where livro_id = l.id
) lt on true
left join lateral (
  select avg(estrelas) as media, count(*) as qtd
  from public.avaliacoes where livro_id = l.id
) a on true;

grant select on public.livros_publicos to anon, authenticated;
