-- Selección personal de cantos: cada integrante solo ve y modifica la suya
create table public.cantoral_seleccion (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  numero integer not null references public.libro_cantos(numero) on delete cascade on update cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, numero)
);
alter table public.cantoral_seleccion enable row level security;
revoke all on public.cantoral_seleccion from anon, authenticated;
grant select, insert, delete on public.cantoral_seleccion to authenticated;
create policy cantoral_seleccion_propia on public.cantoral_seleccion for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
