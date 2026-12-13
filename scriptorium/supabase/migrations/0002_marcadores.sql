-- ============================================================
-- Scriptorium — progresso de leitura por conta (lib/progresso.ts)
-- Idempotente: pode rodar mesmo que a tabela já exista.
-- ============================================================

create table if not exists public.marcadores (
  usuario_id uuid not null references auth.users (id) on delete cascade,
  livro_id uuid not null references public.livros (id) on delete cascade,
  tipo text not null check (tipo in ('manual', 'auto')),
  capitulo int not null,
  paragrafo int not null,
  trecho text,
  atualizado_em timestamptz not null default now(),
  primary key (usuario_id, livro_id, tipo)
);

alter table public.marcadores enable row level security;

drop policy if exists "marcadores: dono lê" on public.marcadores;
create policy "marcadores: dono lê" on public.marcadores
  for select using (auth.uid() = usuario_id);

drop policy if exists "marcadores: dono cria" on public.marcadores;
create policy "marcadores: dono cria" on public.marcadores
  for insert with check (auth.uid() = usuario_id);

drop policy if exists "marcadores: dono edita" on public.marcadores;
create policy "marcadores: dono edita" on public.marcadores
  for update using (auth.uid() = usuario_id);

drop policy if exists "marcadores: dono apaga" on public.marcadores;
create policy "marcadores: dono apaga" on public.marcadores
  for delete using (auth.uid() = usuario_id);
