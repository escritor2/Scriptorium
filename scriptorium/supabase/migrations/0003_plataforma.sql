-- ============================================================
-- Scriptorium — base da plataforma de leitura
-- (status do livro, sinopse, tags, leituras, avaliações, estante,
--  seguidores, comentários, publicação/agendamento de capítulos)
-- Rode DEPOIS de 0001 e 0002, no SQL Editor do Supabase.
-- Idempotente: pode rodar de novo sem quebrar nada.
-- ============================================================

-- ------------------------------------------------------------
-- 1. Livros: status, sinopse completa e tags
-- ------------------------------------------------------------
alter table public.livros
  add column if not exists status text not null default 'em_andamento',
  add column if not exists sinopse text,
  add column if not exists tags text[] not null default '{}';

alter table public.livros drop constraint if exists livros_status_check;
alter table public.livros
  add constraint livros_status_check check (status in ('em_andamento', 'concluido'));

create index if not exists livros_tags_idx on public.livros using gin (tags);


-- ------------------------------------------------------------
-- 2. Capítulos: rascunho / publicado / agendado + contagem de palavras
--    "agendado" = status 'publicado' com publicado_em no futuro.
--    Capítulos já existentes viram publicados agora.
-- ------------------------------------------------------------
alter table public.capitulos
  add column if not exists status text not null default 'publicado',
  add column if not exists publicado_em timestamptz default now(),
  add column if not exists atualizado_em timestamptz not null default now(),
  add column if not exists palavras int generated always as (
    coalesce(array_length(regexp_split_to_array(btrim(conteudo), '\s+'), 1), 0)
  ) stored;

alter table public.capitulos drop constraint if exists capitulos_status_check;
alter table public.capitulos
  add constraint capitulos_status_check check (status in ('rascunho', 'publicado'));

-- leitor só enxerga capítulo publicado e já liberado; o dono do livro vê tudo
drop policy if exists "capitulos: leitura pública" on public.capitulos;
create policy "capitulos: leitura pública"
  on public.capitulos for select
  using (
    (status = 'publicado' and publicado_em <= now())
    or exists (
      select 1 from public.livros
      where livros.id = capitulos.livro_id and livros.autor_id = auth.uid()
    )
  );


-- ------------------------------------------------------------
-- 3. Leituras: 1 linha por visitante, capítulo e dia
--    (contador de leituras, "em alta na semana" e, depois,
--     "onde os leitores param"). Ninguém lê as linhas cruas:
--     só os agregados da view livros_publicos.
-- ------------------------------------------------------------
create table if not exists public.leituras (
  livro_id uuid not null references public.livros (id) on delete cascade,
  capitulo_numero int not null,
  visitante text not null,
  dia date not null default current_date,
  primary key (livro_id, capitulo_numero, visitante, dia)
);
create index if not exists leituras_dia_idx on public.leituras (dia);
alter table public.leituras enable row level security;

create or replace function public.registrar_leitura(p_livro uuid, p_capitulo int, p_visitante text)
returns void
language sql
security definer set search_path = public
as $$
  insert into public.leituras (livro_id, capitulo_numero, visitante)
  select p_livro, p_capitulo, left(p_visitante, 64)
  where exists (select 1 from public.livros where id = p_livro)
  on conflict do nothing;
$$;
grant execute on function public.registrar_leitura(uuid, int, text) to anon, authenticated;


-- ------------------------------------------------------------
-- 4. Avaliações e resenhas (1 por pessoa por livro)
-- ------------------------------------------------------------
create table if not exists public.avaliacoes (
  livro_id uuid not null references public.livros (id) on delete cascade,
  usuario_id uuid not null references public.perfis_autor (id) on delete cascade,
  estrelas int not null check (estrelas between 1 and 5),
  texto text check (char_length(texto) <= 4000),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  primary key (livro_id, usuario_id)
);
alter table public.avaliacoes enable row level security;

drop policy if exists "avaliacoes: leitura pública" on public.avaliacoes;
create policy "avaliacoes: leitura pública" on public.avaliacoes for select using (true);
drop policy if exists "avaliacoes: dono cria" on public.avaliacoes;
create policy "avaliacoes: dono cria" on public.avaliacoes for insert with check (auth.uid() = usuario_id);
drop policy if exists "avaliacoes: dono edita" on public.avaliacoes;
create policy "avaliacoes: dono edita" on public.avaliacoes for update using (auth.uid() = usuario_id);
drop policy if exists "avaliacoes: dono apaga" on public.avaliacoes;
create policy "avaliacoes: dono apaga" on public.avaliacoes for delete using (auth.uid() = usuario_id);


-- ------------------------------------------------------------
-- 5. Estante pessoal: lendo / quero ler / concluído + favorito
-- ------------------------------------------------------------
create table if not exists public.estante (
  usuario_id uuid not null references auth.users (id) on delete cascade,
  livro_id uuid not null references public.livros (id) on delete cascade,
  status text check (status in ('lendo', 'quero_ler', 'concluido')),
  favorito boolean not null default false,
  atualizado_em timestamptz not null default now(),
  primary key (usuario_id, livro_id)
);
alter table public.estante enable row level security;

drop policy if exists "estante: dono lê" on public.estante;
create policy "estante: dono lê" on public.estante for select using (auth.uid() = usuario_id);
drop policy if exists "estante: dono cria" on public.estante;
create policy "estante: dono cria" on public.estante for insert with check (auth.uid() = usuario_id);
drop policy if exists "estante: dono edita" on public.estante;
create policy "estante: dono edita" on public.estante for update using (auth.uid() = usuario_id);
drop policy if exists "estante: dono apaga" on public.estante;
create policy "estante: dono apaga" on public.estante for delete using (auth.uid() = usuario_id);


-- ------------------------------------------------------------
-- 6. Seguir autores. Avisos de capítulo novo são calculados na
--    leitura (capítulos publicados depois de seguido_em), assim
--    capítulos agendados só aparecem quando forem liberados.
-- ------------------------------------------------------------
create table if not exists public.seguidores (
  seguidor_id uuid not null references auth.users (id) on delete cascade,
  autor_id uuid not null references public.perfis_autor (id) on delete cascade,
  seguido_em timestamptz not null default now(),
  primary key (seguidor_id, autor_id),
  check (seguidor_id <> autor_id)
);
alter table public.seguidores enable row level security;

drop policy if exists "seguidores: leitura pública" on public.seguidores;
create policy "seguidores: leitura pública" on public.seguidores for select using (true);
drop policy if exists "seguidores: segue" on public.seguidores;
create policy "seguidores: segue" on public.seguidores for insert with check (auth.uid() = seguidor_id);
drop policy if exists "seguidores: deixa de seguir" on public.seguidores;
create policy "seguidores: deixa de seguir" on public.seguidores for delete using (auth.uid() = seguidor_id);

alter table public.perfis_autor
  add column if not exists avisos_vistos_em timestamptz not null default now();


-- ------------------------------------------------------------
-- 7. Comentários por capítulo
-- ------------------------------------------------------------
create table if not exists public.comentarios (
  id uuid primary key default gen_random_uuid(),
  capitulo_id uuid not null references public.capitulos (id) on delete cascade,
  usuario_id uuid not null references public.perfis_autor (id) on delete cascade,
  texto text not null check (char_length(texto) between 1 and 2000),
  criado_em timestamptz not null default now()
);
create index if not exists comentarios_capitulo_idx on public.comentarios (capitulo_id, criado_em);
alter table public.comentarios enable row level security;

drop policy if exists "comentarios: leitura pública" on public.comentarios;
create policy "comentarios: leitura pública" on public.comentarios for select using (true);
drop policy if exists "comentarios: logado comenta" on public.comentarios;
create policy "comentarios: logado comenta" on public.comentarios for insert with check (auth.uid() = usuario_id);
-- apaga quem escreveu ou o autor do livro (moderação)
drop policy if exists "comentarios: dono ou autor apaga" on public.comentarios;
create policy "comentarios: dono ou autor apaga" on public.comentarios for delete using (
  auth.uid() = usuario_id
  or exists (
    select 1 from public.capitulos c join public.livros l on l.id = c.livro_id
    where c.id = comentarios.capitulo_id and l.autor_id = auth.uid()
  )
);


-- ------------------------------------------------------------
-- 8. View pública com tudo que listagens e rankings precisam.
--    Roda com permissão do dono (não do visitante) para poder
--    agregar leituras, mas só expõe colunas públicas e totais.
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
  coalesce(a.qtd, 0)             as num_avaliacoes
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
