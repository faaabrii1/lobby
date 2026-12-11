-- Nexo chat, parte 5: ajustes completos de cada canal.
-- Ícono, +18, canales privados por rango, solo lectura, límite de personas y calidad de audio en los de voz.
-- Hace falta haber corrido antes chat.sql, chat2.sql, chat3.sql y chat4.sql.
-- Pegalo entero en Supabase → SQL Editor → New query → Run. Se puede correr más de una vez.

-- ---------- Columnas nuevas ----------
alter table public.channels add column if not exists icon text;
alter table public.channels add column if not exists nsfw boolean not null default false;
alter table public.channels add column if not exists private boolean not null default false;
alter table public.channels add column if not exists view_roles uuid[] not null default '{}';
alter table public.channels add column if not exists readonly boolean not null default false;
alter table public.channels add column if not exists send_roles uuid[] not null default '{}';
alter table public.channels add column if not exists user_limit int not null default 0;
alter table public.channels add column if not exists bitrate int not null default 64;

alter table public.channels drop constraint if exists channels_icon_ok;
alter table public.channels add constraint channels_icon_ok check (icon is null or char_length(icon) <= 16);
alter table public.channels drop constraint if exists channels_limit_ok;
alter table public.channels add constraint channels_limit_ok check (user_limit between 0 and 99);
alter table public.channels drop constraint if exists channels_bitrate_ok;
alter table public.channels add constraint channels_bitrate_ok check (bitrate between 8 and 256);

-- ---------- Quién ve y quién escribe ----------
-- Los que pueden manejar canales (o el dueño, o un admin) ven y escriben en todos.
create or replace function public.has_any_role(s uuid, roles uuid[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from member_roles mr where mr.server_id = s and mr.user_id = auth.uid() and mr.role_id = any(roles)) $$;

create or replace function public.can_view_chan(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from channels ch join members m on m.server_id = ch.server_id and m.user_id = auth.uid()
    where ch.id = c and (not ch.private or has_perm(ch.server_id, 512) or has_any_role(ch.server_id, ch.view_roles))
  ) $$;

create or replace function public.can_send_chan(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from channels ch where ch.id = c and can_view_chan(c)
      and (not ch.readonly or has_perm(ch.server_id, 512) or has_any_role(ch.server_id, ch.send_roles))
  ) $$;

-- Leer mensajes: en los canales privados, solo quien lo puede ver
create or replace function public.can_see_message(c uuid, d uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select case
     when c is not null then can_view_chan(c)
     else in_dm(d)
   end $$;

-- Ver la lista de canales: los privados no aparecen para quien no los puede ver
drop policy if exists "ver canales" on public.channels;
create policy "ver canales" on public.channels for select to authenticated using (can_view_chan(id));

-- Escribir: además de verlo, en los de solo lectura hace falta un rango permitido
drop policy if exists "escribir mensajes" on public.messages;
-- (es la misma regla de chat3.sql, con el chequeo de solo lectura sumado)
create policy "escribir mensajes" on public.messages for insert to authenticated with check (
  author = auth.uid() and can_see_message(channel_id, dm_id)
  and call is null and sys is null and pinned_at is null
  and (channel_id is null or (
    can_send_chan(channel_id)
    and has_perm(chan_server(channel_id), 1)
    and (file is null and image is null or has_perm(chan_server(channel_id), 2))
    and (poll is null or has_perm(chan_server(channel_id), 8)))));
