-- Notificaciones push: guarda la suscripción de cada teléfono o computadora que las activó.
-- No modifica ni borra ninguna tabla existente.
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists push_subscriptions_user_id_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

-- Cada usuario solo ve, crea, actualiza y borra sus propias suscripciones.
-- El envío lo hace la Edge Function enviar-notificacion en el servidor.
drop policy if exists "push_select_propias" on public.push_subscriptions;
create policy "push_select_propias" on public.push_subscriptions
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "push_insert_propias" on public.push_subscriptions;
create policy "push_insert_propias" on public.push_subscriptions
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "push_update_propias" on public.push_subscriptions;
create policy "push_update_propias" on public.push_subscriptions
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "push_delete_propias" on public.push_subscriptions;
create policy "push_delete_propias" on public.push_subscriptions
  for delete to authenticated using ((select auth.uid()) = user_id);
