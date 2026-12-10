-- Nexo chat, parte 2: rangos con permisos, invitaciones que vencen, archivos, audios, encuestas,
-- mensajes programados, perfiles más completos y anti-spam.
-- Pegalo entero en Supabase → SQL Editor → New query → Run. Se puede correr más de una vez.

-- ---------- Columnas nuevas ----------
alter table public.profiles add column if not exists banner text;
alter table public.profiles add column if not exists accent text;
alter table public.profiles add column if not exists pronouns text;
alter table public.profiles add column if not exists custom_status text;
alter table public.profiles add column if not exists games jsonb;
alter table public.profiles drop constraint if exists profiles_custom_len;
alter table public.profiles add constraint profiles_custom_len check (char_length(coalesce(custom_status, '')) <= 80 and char_length(coalesce(pronouns, '')) <= 24);

alter table public.servers add column if not exists description text;
alter table public.servers add column if not exists banner text;
alter table public.servers add column if not exists everyone_perms bigint not null default 239;

alter table public.channels add column if not exists slowmode int not null default 0;

alter table public.messages add column if not exists file jsonb;
alter table public.messages add column if not exists poll jsonb;
alter table public.messages add column if not exists invite text;
do $$ declare c record; begin
  for c in select conname from pg_constraint where conrelid = 'public.messages'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%image IS NOT NULL%' loop
    execute format('alter table public.messages drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.messages drop constraint if exists messages_has_content;
alter table public.messages add constraint messages_has_content check (body <> '' or image is not null or file is not null or poll is not null or invite is not null);

-- ---------- Rangos ----------
-- Permisos (se suman): 1 escribir · 2 subir archivos · 4 reaccionar · 8 encuestas · 16 mencionar a todos
-- 32 entrar a voz · 64 cámara y pantalla · 128 invitar · 256 borrar mensajes ajenos · 512 canales
-- 1024 echar · 2048 banear · 4096 rangos · 8192 ajustes del servidor · 16384 administrador
create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.servers on delete cascade,
  name text not null check (char_length(name) between 1 and 32),
  color text,
  position int not null default 1,
  perms bigint not null default 0,
  hoist boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.member_roles (
  server_id uuid not null,
  user_id uuid not null,
  role_id uuid not null references public.roles on delete cascade,
  primary key (user_id, role_id),
  foreign key (server_id, user_id) references public.members (server_id, user_id) on delete cascade
);
create table if not exists public.bans (
  server_id uuid not null references public.servers on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  by_user uuid references public.profiles on delete set null,
  reason text,
  created_at timestamptz not null default now(),
  primary key (server_id, user_id)
);

create or replace function public.my_perms(s uuid) returns bigint
language sql stable security definer set search_path = public as $$
  select case
    when exists (select 1 from servers where id = s and owner = auth.uid()) then 32767
    when not exists (select 1 from members where server_id = s and user_id = auth.uid()) then 0
    else (select coalesce(sv.everyone_perms, 0) | coalesce((select bit_or(r.perms) from member_roles mr join roles r on r.id = mr.role_id where mr.server_id = s and mr.user_id = auth.uid()), 0)
            | case when exists (select 1 from members where server_id = s and user_id = auth.uid() and role = 'admin') then 16384 else 0 end
          from servers sv where sv.id = s)
  end $$;
create or replace function public.has_perm(s uuid, p bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select (my_perms(s) & (p | 16384)) <> 0 $$;
-- Posición más alta de rango que tiene alguien (el dueño está por encima de todos)
create or replace function public.top_pos(s uuid, u uuid) returns int
language sql stable security definer set search_path = public as $$
  select case when exists (select 1 from servers where id = s and owner = u) then 100000
    else coalesce((select max(r.position) from member_roles mr join roles r on r.id = mr.role_id where mr.server_id = s and mr.user_id = u), 0) end $$;
create or replace function public.chan_server(c uuid) returns uuid
language sql stable security definer set search_path = public as $$ select server_id from channels where id = c $$;

alter table public.roles enable row level security;
alter table public.member_roles enable row level security;
alter table public.bans enable row level security;
drop policy if exists "ver rangos" on public.roles;
create policy "ver rangos" on public.roles for select to authenticated using (is_member(server_id));
drop policy if exists "crear rangos" on public.roles;
create policy "crear rangos" on public.roles for insert to authenticated with check (has_perm(server_id, 4096) and position < top_pos(server_id, auth.uid()));
drop policy if exists "editar rangos" on public.roles;
create policy "editar rangos" on public.roles for update to authenticated using (has_perm(server_id, 4096) and position < top_pos(server_id, auth.uid())) with check (position < top_pos(server_id, auth.uid()));
drop policy if exists "borrar rangos" on public.roles;
create policy "borrar rangos" on public.roles for delete to authenticated using (has_perm(server_id, 4096) and position < top_pos(server_id, auth.uid()));
drop policy if exists "ver rangos de miembros" on public.member_roles;
create policy "ver rangos de miembros" on public.member_roles for select to authenticated using (is_member(server_id));
drop policy if exists "dar rangos" on public.member_roles;
create policy "dar rangos" on public.member_roles for insert to authenticated with check (has_perm(server_id, 4096) and (select position from roles where id = role_id and roles.server_id = member_roles.server_id) < top_pos(server_id, auth.uid()));
drop policy if exists "sacar rangos" on public.member_roles;
create policy "sacar rangos" on public.member_roles for delete to authenticated using (has_perm(server_id, 4096) and (select position from roles where id = role_id) < top_pos(server_id, auth.uid()));
drop policy if exists "ver baneos" on public.bans;
create policy "ver baneos" on public.bans for select to authenticated using (has_perm(server_id, 2048));
drop policy if exists "desbanear" on public.bans;
create policy "desbanear" on public.bans for delete to authenticated using (has_perm(server_id, 2048));

-- Reglas viejas que ahora dependen de los permisos
drop policy if exists "editar servidor" on public.servers;
create policy "editar servidor" on public.servers for update to authenticated using (has_perm(id, 8192));
drop policy if exists "crear canales" on public.channels;
create policy "crear canales" on public.channels for insert to authenticated with check (has_perm(server_id, 512));
drop policy if exists "editar canales" on public.channels;
create policy "editar canales" on public.channels for update to authenticated using (has_perm(server_id, 512));
drop policy if exists "borrar canales" on public.channels;
create policy "borrar canales" on public.channels for delete to authenticated using (has_perm(server_id, 512));
drop policy if exists "salir o echar" on public.members;
create policy "salir o echar" on public.members for delete to authenticated using (
  (user_id = auth.uid() and role <> 'owner')
  or (role <> 'owner' and has_perm(server_id, 1024) and top_pos(server_id, user_id) < top_pos(server_id, auth.uid())));
drop policy if exists "escribir mensajes" on public.messages;
create policy "escribir mensajes" on public.messages for insert to authenticated with check (
  author = auth.uid() and can_see_message(channel_id, dm_id)
  and (channel_id is null or (
    has_perm(chan_server(channel_id), 1)
    and (file is null and image is null or has_perm(chan_server(channel_id), 2))
    and (poll is null or has_perm(chan_server(channel_id), 8)))));
drop policy if exists "borrar mensajes" on public.messages;
create policy "borrar mensajes" on public.messages for delete to authenticated using (
  author = auth.uid() or (channel_id is not null and has_perm(chan_server(channel_id), 256)));
drop policy if exists "reaccionar" on public.reactions;
create policy "reaccionar" on public.reactions for insert to authenticated with check (
  user_id = auth.uid() and exists (select 1 from messages m where m.id = message_id and can_see_message(m.channel_id, m.dm_id)
    and (m.channel_id is null or has_perm(chan_server(m.channel_id), 4))));

create or replace function public.ban_member(p_server uuid, p_user uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not has_perm(p_server, 2048) then raise exception 'sin permiso'; end if;
  if top_pos(p_server, p_user) >= top_pos(p_server, auth.uid()) then raise exception 'no podés banear a alguien con un rango igual o mayor'; end if;
  insert into bans (server_id, user_id, by_user, reason) values (p_server, p_user, auth.uid(), left(p_reason, 200)) on conflict do nothing;
  delete from members where server_id = p_server and user_id = p_user;
end $$;

-- ---------- Invitaciones que vencen ----------
create table if not exists public.invites (
  code text primary key default substr(md5(random()::text || clock_timestamp()::text), 1, 10),
  server_id uuid not null references public.servers on delete cascade,
  created_by uuid not null references public.profiles on delete cascade default auth.uid(),
  expires_at timestamptz,
  max_uses int,
  uses int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.invites enable row level security;
drop policy if exists "ver invitaciones" on public.invites;
create policy "ver invitaciones" on public.invites for select to authenticated using (is_member(server_id));
drop policy if exists "crear invitaciones" on public.invites;
create policy "crear invitaciones" on public.invites for insert to authenticated with check (created_by = auth.uid() and has_perm(server_id, 128));
drop policy if exists "borrar invitaciones" on public.invites;
create policy "borrar invitaciones" on public.invites for delete to authenticated using (created_by = auth.uid() or has_perm(server_id, 8192));

-- Datos para dibujar la tarjeta de una invitación (aunque todavía no seas miembro)
create or replace function public.invite_info(p_code text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('code', i.code, 'server', s.id, 'name', s.name, 'icon', s.icon, 'banner', s.banner,
    'members', (select count(*) from members where server_id = s.id),
    'expires_at', i.expires_at, 'valid', (i.expires_at is null or i.expires_at > now()) and (i.max_uses is null or i.uses < i.max_uses),
    'joined', exists (select 1 from members where server_id = s.id and user_id = auth.uid()))
  from invites i join servers s on s.id = i.server_id where i.code = p_code $$;

create or replace function public.join_server(p_invite text) returns uuid
language plpgsql security definer set search_path = public as $$
declare s uuid; inv invites;
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;
  select * into inv from invites where code = lower(trim(p_invite));
  if inv.code is null then raise exception 'invitación inválida'; end if;
  if inv.expires_at is not null and inv.expires_at < now() then raise exception 'la invitación venció'; end if;
  if inv.max_uses is not null and inv.uses >= inv.max_uses then raise exception 'la invitación ya se usó todas las veces'; end if;
  s := inv.server_id;
  if exists (select 1 from bans where server_id = s and user_id = auth.uid()) then raise exception 'estás baneado de este servidor'; end if;
  if not exists (select 1 from members where server_id = s and user_id = auth.uid()) then
    insert into members (server_id, user_id) values (s, auth.uid());
    update invites set uses = uses + 1 where code = inv.code;
  end if;
  return s;
end $$;

-- Amigos y servidores en común, para el perfil
create or replace function public.mutuals(p_other uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'friends', coalesce((select json_agg(x) from (
      select case when f1.a = auth.uid() then f1.b else f1.a end as x from friends f1
      where f1.accepted and auth.uid() in (f1.a, f1.b)
      intersect
      select case when f2.a = p_other then f2.b else f2.a end from friends f2 where f2.accepted and p_other in (f2.a, f2.b)) t), '[]'::json),
    'servers', coalesce((select json_agg(m1.server_id) from members m1 join members m2 on m2.server_id = m1.server_id and m2.user_id = p_other where m1.user_id = auth.uid()), '[]'::json)) $$;

-- ---------- Encuestas ----------
create table if not exists public.votes (
  message_id bigint not null references public.messages on delete cascade,
  user_id uuid not null references public.profiles on delete cascade default auth.uid(),
  option int not null check (option between 0 and 9),
  primary key (message_id, user_id, option)
);
alter table public.votes enable row level security;
drop policy if exists "ver votos" on public.votes;
create policy "ver votos" on public.votes for select to authenticated using (exists (select 1 from messages m where m.id = message_id and can_see_message(m.channel_id, m.dm_id)));
drop policy if exists "votar" on public.votes;
create policy "votar" on public.votes for insert to authenticated with check (user_id = auth.uid() and exists (
  select 1 from messages m where m.id = message_id and m.poll is not null and can_see_message(m.channel_id, m.dm_id)
  and (m.poll->>'ends' is null or (m.poll->>'ends')::timestamptz > now())));
drop policy if exists "sacar voto" on public.votes;
create policy "sacar voto" on public.votes for delete to authenticated using (user_id = auth.uid());

-- ---------- Mensajes programados ----------
create table if not exists public.scheduled (
  id bigint generated always as identity primary key,
  author uuid not null references public.profiles on delete cascade default auth.uid(),
  channel_id uuid references public.channels on delete cascade,
  dm_id uuid references public.dms on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  send_at timestamptz not null,
  created_at timestamptz not null default now(),
  check ((channel_id is null) <> (dm_id is null))
);
alter table public.scheduled enable row level security;
drop policy if exists "ver mis programados" on public.scheduled;
create policy "ver mis programados" on public.scheduled for select to authenticated using (author = auth.uid());
drop policy if exists "programar" on public.scheduled;
create policy "programar" on public.scheduled for insert to authenticated with check (
  author = auth.uid() and can_see_message(channel_id, dm_id) and send_at > now() and send_at < now() + interval '30 days'
  and (select count(*) from scheduled where author = auth.uid()) < 25);
drop policy if exists "cancelar programado" on public.scheduled;
create policy "cancelar programado" on public.scheduled for delete to authenticated using (author = auth.uid());

create or replace function public.flush_scheduled() returns void
language sql security definer set search_path = public as $$
  with due as (delete from scheduled where send_at <= now() returning *)
  insert into messages (channel_id, dm_id, author, body) select channel_id, dm_id, author, body from due $$;
create extension if not exists pg_cron;
select cron.schedule('nexo-programados', '* * * * *', 'select public.flush_scheduled()');

-- ---------- Anti-spam ----------
create or replace function public.msg_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int; sm int;
begin
  new.created_at := now();
  if auth.uid() is null then return new; end if;  -- mensajes programados
  select count(*) into n from messages where author = new.author and created_at > now() - interval '10 seconds';
  if n >= 8 then raise exception 'spam: esperá unos segundos antes de seguir mandando'; end if;
  if new.body <> '' and (select count(*) from messages where author = new.author and body = new.body and created_at > now() - interval '30 seconds') >= 3 then
    raise exception 'spam: estás mandando el mismo mensaje muchas veces';
  end if;
  if new.channel_id is not null then
    select slowmode into sm from channels where id = new.channel_id;
    if coalesce(sm, 0) > 0 and not has_perm(chan_server(new.channel_id), 256)
       and exists (select 1 from messages where author = new.author and channel_id = new.channel_id and created_at > now() - make_interval(secs => sm)) then
      raise exception 'modo lento: en este canal se puede escribir cada % segundos', sm;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists msg_guard on public.messages;
create trigger msg_guard before insert on public.messages for each row execute function public.msg_guard();

-- ---------- Permisos para la app ----------
-- Que nadie con permisos de ajustes pueda cambiar el dueño del servidor
revoke update on public.servers from authenticated;
grant update (name, icon, description, banner, everyone_perms) on public.servers to authenticated;
revoke update on public.profiles from authenticated;
grant update (name, avatar, status, game, bio, seen_at, banner, accent, pronouns, custom_status, games) on public.profiles to authenticated;
grant select, insert, update, delete on public.roles to authenticated;
grant select, insert, delete on public.member_roles to authenticated;
grant select, delete on public.bans to authenticated;
grant select, insert, delete on public.invites to authenticated;
grant select, insert, delete on public.votes to authenticated;
grant select, insert, delete on public.scheduled to authenticated;
grant execute on function public.my_perms(uuid), public.has_perm(uuid, bigint), public.top_pos(uuid, uuid), public.chan_server(uuid),
  public.ban_member(uuid, uuid, text), public.invite_info(text), public.join_server(text), public.mutuals(uuid) to authenticated;
revoke execute on function public.flush_scheduled() from public, anon, authenticated;
revoke all on all tables in schema public from anon;

do $$ begin
  begin alter publication supabase_realtime add table public.votes; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.roles; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.member_roles; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.servers; exception when duplicate_object then null; end;
end $$;
alter table public.votes replica identity full;
alter table public.member_roles replica identity full;

-- ---------- Archivos del chat: imágenes, audios, videos y archivos comunes, hasta 25 MB ----------
update storage.buckets set file_size_limit = 26214400, allowed_mime_types = array[
  'image/*', 'audio/*', 'video/*', 'application/pdf', 'text/plain', 'application/json',
  'application/zip', 'application/x-zip-compressed', 'application/x-7z-compressed', 'application/vnd.rar', 'application/x-rar-compressed',
  'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation']
where id = 'chat';
