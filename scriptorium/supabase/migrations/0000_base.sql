-- ============================================================
-- Scriptorium — schema base (rode PRIMEIRO, antes das migrações)
-- ============================================================

create extension if not exists "pgcrypto";

create table if not exists public.perfis_autor (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null,
  bio text,
  criado_em timestamptz not null default now()
);

create table if not exists public.livros (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  descricao text not null default '',
  sinopse text,
  genero text,
  capa_url text,
  criado_em timestamptz not null default now(),
  autor_id uuid references public.perfis_autor (id) on delete cascade,
  status text not null default 'em_andamento' check (status in ('em_andamento','concluido')),
  tags text[] not null default '{}'
);

create table if not exists public.capitulos (
  id uuid primary key default gen_random_uuid(),
  livro_id uuid not null references public.livros (id) on delete cascade,
  numero int not null,
  titulo text not null,
  conteudo text not null default '',
  status text not null default 'publicado' check (status in ('rascunho','publicado')),
  publicado_em timestamptz default now(),
  atualizado_em timestamptz not null default now(),
  palavras int generated always as (coalesce(array_length(regexp_split_to_array(btrim(conteudo), '\s+'), 1), 0)) stored,
  unique (livro_id, numero)
);
