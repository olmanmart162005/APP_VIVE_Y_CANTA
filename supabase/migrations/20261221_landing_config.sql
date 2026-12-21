-- Datos editables de la página pública (landing). Una sola fila (id = 1).
-- Lectura pública; solo un admin puede modificarla. No modifica ninguna tabla existente.
create table if not exists public.landing_config (
  id smallint primary key default 1 check (id = 1),
  telefono text not null default '+504 9854-6476',
  whatsapp text not null default '50498546476',
  mensaje_whatsapp text not null default '¡Hola, Coro Vive y Canta! Me gustaría cotizar su participación en una celebración.',
  tiktok_url text default 'https://www.tiktok.com/@vive_y_canta',
  tiktok_usuario text default '@vive_y_canta',
  facebook_url text default 'https://www.facebook.com/share/1Kbz4nqRho/',
  instagram_url text,
  youtube_url text,
  parroquia_nombre text not null default 'Parroquia Nuestro Señor de Esquipulas',
  ubicacion_texto text not null default 'El Triunfo, Choluteca, Honduras',
  mapa_busqueda text not null default '42C4+MR4, El Triunfo, Choluteca, Honduras',
  mapa_url text default 'https://maps.google.com/?cid=1411453581992597446',
  hero_texto text default 'Voces e instrumentos en vivo para que tu celebración suene como se siente. Cantamos en El Triunfo y en toda la zona sur de Choluteca.',
  nosotros_parrafo1 text default 'Somos el Coro de Alabanza Vive y Canta, de la Parroquia Nuestro Señor de Esquipulas, en El Triunfo, Choluteca. Ponemos nuestra voz al servicio de la liturgia y de la comunidad, para que cada celebración se viva con alegría y fe.',
  nosotros_parrafo2 text default 'Ensayamos cada semana, preparamos el repertorio según el tiempo litúrgico y acompañamos las misas de la parroquia, los conciertos de alabanza y las fechas especiales de las familias que nos invitan.',
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
insert into public.landing_config (id) values (1) on conflict (id) do nothing;
alter table public.landing_config enable row level security;
create policy "landing_config_lectura_publica" on public.landing_config
  for select to anon, authenticated using (true);
create policy "landing_config_editar_admin" on public.landing_config
  for update to authenticated
  using (public.current_user_has_role(array['admin']))
  with check (public.current_user_has_role(array['admin']));
grant select on public.landing_config to anon, authenticated;
grant update on public.landing_config to authenticated;
