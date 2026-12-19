-- Configuración de la tabla compartida del muro Amigos CR_LOUIS.
-- Ejecutar en Supabase: SQL Editor -> New query -> Run.

create table if not exists public.notas (
  id uuid primary key default gen_random_uuid(),
  autor text not null check (char_length(autor) between 2 and 60),
  texto text not null check (char_length(texto) between 3 and 280),
  fecha timestamptz not null default now(),
  estado text not null default 'approved' check (estado in ('approved', 'hidden', 'deleted')),
  privada boolean not null default false
);

alter table public.notas enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.notas to anon, authenticated;

drop policy if exists "Leer notas aprobadas" on public.notas;
drop policy if exists "Publicar notas" on public.notas;
drop policy if exists "Moderar notas" on public.notas;
drop policy if exists "Eliminar notas" on public.notas;
drop policy if exists "Cualquiera puede leer notas aprobadas" on public.notas;
drop policy if exists "Cualquiera puede publicar una nota" on public.notas;

create policy "Leer notas aprobadas"
on public.notas for select
to anon, authenticated
using (estado = 'approved' and privada = false);

create policy "Publicar notas"
on public.notas for insert
to anon, authenticated
with check (estado = 'approved' and privada = false);

-- El panel del anfitrión usa el PIN de la página para mostrar estas acciones.
-- Para una seguridad empresarial, sustituir estas políticas por Supabase Auth.
create policy "Moderar notas"
on public.notas for update
to anon, authenticated
using (true)
with check (estado in ('approved', 'hidden', 'deleted'));

create policy "Eliminar notas"
on public.notas for delete
to anon, authenticated
using (true);
