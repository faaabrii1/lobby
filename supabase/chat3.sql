-- Nexo chat, parte 3: grupos privados, llamadas en el historial y mensajes fijados.
-- Hace falta haber corrido antes chat.sql y chat2.sql.
-- Pegalo entero en Supabase → SQL Editor → New query → Run. Se puede correr más de una vez.

-- ---------- Grupos privados ----------
alter table public.dms alter column a drop not null;
alter table public.dms alter column b drop not null;
alter table public.dms add column if not exists kind text not null default 'dm';
alter table public.dms add column if not exists name text;
alter table public.dms add column if not exists icon text;
alter table public.dms add column if not exists owner uuid references public.profiles on delete set null;
alter table public.dms drop constraint if exists dms_kind_ok;
alter table public.dms add constraint dms_kind_ok check (
  (kind = 'dm' and a is not null and b is not null) or (kind = 'group' and a is null and b is null));
alter table public.dms drop constraint if exists dms_name_len;
alter table public.dms add constraint dms_name_len check (char_length(coalesce(name, '')) <= 60);

create table if not exists public.dm_members (
  dm_id uuid not null references public.dms on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  added_at timestamptz not null default now(),
  primary key (dm_id, user_id)
);
create index if not exists dm_members_user on public.dm_members (user_id);

-- ¿Estoy en este privado o grupo?
create or replace function public.in_dm(d uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from dms where id = d and auth.uid() in (a, b))
       or exists (select 1 from dm_members where dm_id = d and user_id = auth.uid()) $$;

create or replace function public.can_see_message(c uuid, d uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select case
     when c is not null then exists (select 1 from channels ch join members m on m.server_id = ch.server_id where ch.id = c and m.user_id = auth.uid())
     else in_dm(d)
   end $$;

alter table public.dm_members enable row level security;
drop policy if exists "ver mis privados" on public.dms;
create policy "ver mis privados" on public.dms for select to authenticated using (in_dm(id));
drop policy if exists "ver integrantes del grupo" on public.dm_members;
create policy "ver integrantes del grupo" on public.dm_members for select to authenticated using (in_dm(dm_id));

-- ---------- Mensajes: llamadas, avisos del grupo y fijados ----------
alter table public.messages add column if not exists call jsonb;
alter table public.messages add column if not exists sys jsonb;
alter table public.messages add column if not exists pinned_at timestamptz;
alter table public.messages add column if not exists pinned_by uuid references public.profiles on delete set null;
alter table public.messages drop constraint if exists messages_has_content;
alter table public.messages add constraint messages_has_content check (
  body <> '' or image is not null or file is not null or poll is not null or invite is not null or call is not null or sys is not null);
create index if not exists messages_pinned on public.messages (coalesce(channel_id, dm_id), pinned_at) where pinned_at is not null;

-- Las llamadas, los avisos y los fijados solo los pone Nexo (con las funciones de abajo), no a mano
drop policy if exists "escribir mensajes" on public.messages;
create policy "escribir mensajes" on public.messages for insert to authenticated with check (
  author = auth.uid() and can_see_message(channel_id, dm_id)
  and call is null and sys is null and pinned_at is null
  and (channel_id is null or (
    has_perm(chan_server(channel_id), 1)
    and (file is null and image is null or has_perm(chan_server(channel_id), 2))
    and (poll is null or has_perm(chan_server(channel_id), 8)))));
revoke update on public.messages from authenticated;
grant update (body, edited_at) on public.messages to authenticated;

-- Aviso dentro del grupo ("Fulano agregó a Mengano")
create or replace function public.group_note(p_dm uuid, p_sys jsonb) returns void
language sql security definer set search_path = public as
$$ insert into messages (dm_id, author, body, sys) values (p_dm, auth.uid(), '', p_sys) $$;

create or replace function public.are_friends(x uuid, y uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from friends where a = least(x, y) and b = greatest(x, y) and accepted) $$;

create or replace function public.create_group(p_users uuid[], p_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare d uuid; u uuid; them uuid[] := array(select distinct x from unnest(p_users) x where x is not null and x <> auth.uid());
begin
  if auth.uid() is null then raise exception 'no válido'; end if;
  if coalesce(array_length(them, 1), 0) < 1 then raise exception 'elegí al menos un amigo'; end if;
  if array_length(them, 1) > 9 then raise exception 'un grupo puede tener hasta 10 personas'; end if;
  foreach u in array them loop
    if not are_friends(auth.uid(), u) then raise exception 'solo podés sumar a tus amigos'; end if;
  end loop;
  insert into dms (kind, name, owner) values ('group', nullif(trim(coalesce(p_name, '')), ''), auth.uid()) returning id into d;
  insert into dm_members (dm_id, user_id) select d, x from unnest(them || auth.uid()) x;
  perform group_note(d, jsonb_build_object('kind', 'create'));
  return d;
end $$;

create or replace function public.group_add(p_dm uuid, p_users uuid[]) returns void
language plpgsql security definer set search_path = public as $$
declare u uuid; added uuid[] := '{}';
begin
  if not exists (select 1 from dms where id = p_dm and kind = 'group') or not in_dm(p_dm) then raise exception 'no estás en ese grupo'; end if;
  foreach u in array coalesce(p_users, '{}') loop
    if exists (select 1 from dm_members where dm_id = p_dm and user_id = u) then continue; end if;
    if not are_friends(auth.uid(), u) then raise exception 'solo podés sumar a tus amigos'; end if;
    if (select count(*) from dm_members where dm_id = p_dm) >= 10 then raise exception 'un grupo puede tener hasta 10 personas'; end if;
    insert into dm_members (dm_id, user_id) values (p_dm, u); added := added || u;
  end loop;
  if array_length(added, 1) > 0 then perform group_note(p_dm, jsonb_build_object('kind', 'add', 'users', to_jsonb(added))); end if;
end $$;

create or replace function public.group_leave(p_dm uuid) returns void
language plpgsql security definer set search_path = public as $$
declare nxt uuid;
begin
  if not exists (select 1 from dm_members where dm_id = p_dm and user_id = auth.uid()) then return; end if;
  perform group_note(p_dm, jsonb_build_object('kind', 'leave'));
  delete from dm_members where dm_id = p_dm and user_id = auth.uid();
  select user_id into nxt from dm_members where dm_id = p_dm order by added_at limit 1;
  if nxt is null then delete from dms where id = p_dm;
  else update dms set owner = nxt where id = p_dm and (owner is null or owner = auth.uid()); end if;
end $$;

create or replace function public.group_kick(p_dm uuid, p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from dms where id = p_dm and kind = 'group' and owner = auth.uid()) then raise exception 'solo quien creó el grupo puede sacar gente'; end if;
  if p_user = auth.uid() then raise exception 'para irte usá Salir del grupo'; end if;
  delete from dm_members where dm_id = p_dm and user_id = p_user;
  perform group_note(p_dm, jsonb_build_object('kind', 'kick', 'users', jsonb_build_array(p_user)));
end $$;

create or replace function public.group_edit(p_dm uuid, p_name text, p_icon text) returns void
language plpgsql security definer set search_path = public as $$
declare old text;
begin
  if not exists (select 1 from dms where id = p_dm and kind = 'group') or not in_dm(p_dm) then raise exception 'no estás en ese grupo'; end if;
  if p_icon is not null and p_icon <> '' and p_icon !~ '^https://' then raise exception 'imagen no válida'; end if;
  select name into old from dms where id = p_dm;
  update dms set name = nullif(trim(coalesce(p_name, '')), ''), icon = nullif(p_icon, '') where id = p_dm;
  if coalesce(old, '') is distinct from coalesce(nullif(trim(coalesce(p_name, '')), ''), '') then
    perform group_note(p_dm, jsonb_build_object('kind', 'rename', 'name', nullif(trim(coalesce(p_name, '')), '')));
  end if;
end $$;

-- ---------- Llamadas en el historial ----------
-- Al empezar una llamada queda un mensaje; si ya había una abierta en ese chat, te sumás a esa
create or replace function public.call_start(p_dm uuid) returns bigint
language plpgsql security definer set search_path = public as $$
declare m bigint; a uuid;
begin
  if not in_dm(p_dm) then raise exception 'no estás en ese chat'; end if;
  select id, author into m, a from messages where dm_id = p_dm and call is not null and call->>'ended' is null
    and created_at > now() - interval '12 hours' order by id desc limit 1;
  if m is not null then
    if a <> auth.uid() then update messages set call = call || jsonb_build_object('answered', true) where id = m; end if;
    return m;
  end if;
  insert into messages (dm_id, author, body, call) values (p_dm, auth.uid(), '', jsonb_build_object('started', now())) returning id into m;
  return m;
end $$;

create or replace function public.call_end(p_dm uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not in_dm(p_dm) then return; end if;
  update messages set call = call || jsonb_build_object('ended', now())
    where dm_id = p_dm and call is not null and call->>'ended' is null;
end $$;

-- ---------- Mensajes fijados ----------
create or replace function public.pin_message(p_id bigint, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
declare c uuid; d uuid;
begin
  select channel_id, dm_id into c, d from messages where id = p_id;
  if not found or not can_see_message(c, d) then raise exception 'no encontré ese mensaje'; end if;
  if c is not null and not has_perm(chan_server(c), 256) then raise exception 'no tenés permiso para fijar mensajes acá'; end if;
  if p_on and (select count(*) from messages where pinned_at is not null and (channel_id = c or dm_id = d)) >= 50 then
    raise exception 'ya hay 50 mensajes fijados: sacá alguno primero';
  end if;
  update messages set pinned_at = case when p_on then now() end, pinned_by = case when p_on then auth.uid() end where id = p_id;
end $$;

-- ---------- Permisos y tiempo real ----------
grant select on public.dm_members to authenticated;
grant execute on function public.in_dm(uuid), public.are_friends(uuid, uuid), public.create_group(uuid[], text), public.group_add(uuid, uuid[]),
  public.group_leave(uuid), public.group_kick(uuid, uuid), public.group_edit(uuid, text, text),
  public.call_start(uuid), public.call_end(uuid), public.pin_message(bigint, boolean) to authenticated;
revoke execute on function public.group_note(uuid, jsonb) from public, anon, authenticated;
revoke all on all tables in schema public from anon;

do $$ begin
  begin alter publication supabase_realtime add table public.dm_members; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.dms; exception when duplicate_object then null; end;
end $$;
alter table public.dm_members replica identity full;
