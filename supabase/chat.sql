-- Nexo: chat estilo Discord. Pegalo entero en Supabase → SQL Editor → Run.
-- Se puede correr más de una vez: no borra mensajes ni servidores.

create extension if not exists pgcrypto;

-- ---------- Tablas ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(name) between 2 and 32),
  tag text not null unique default lpad((floor(random() * 10000))::int::text, 4, '0') || substr(md5(random()::text), 1, 2),
  avatar text,
  status text not null default 'online' check (status in ('online', 'idle', 'dnd', 'invisible')),
  game text,
  bio text check (char_length(bio) <= 190),
  seen_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.servers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 40),
  icon text,
  owner uuid not null references public.profiles on delete cascade,
  invite text not null unique default substr(md5(random()::text || clock_timestamp()::text), 1, 8),
  created_at timestamptz not null default now()
);

create table if not exists public.members (
  server_id uuid not null references public.servers on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  joined_at timestamptz not null default now(),
  primary key (server_id, user_id)
);

create table if not exists public.channels (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.servers on delete cascade,
  name text not null check (char_length(name) between 1 and 32),
  topic text,
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.dms (
  id uuid primary key default gen_random_uuid(),
  a uuid not null references public.profiles on delete cascade,
  b uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  check (a < b),
  unique (a, b)
);

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  channel_id uuid references public.channels on delete cascade,
  dm_id uuid references public.dms on delete cascade,
  author uuid not null references public.profiles on delete cascade default auth.uid(),
  body text not null default '' check (char_length(body) <= 2000),
  image text,
  reply_to bigint references public.messages on delete set null,
  edited_at timestamptz,
  created_at timestamptz not null default now(),
  check ((channel_id is null) <> (dm_id is null)),
  check (body <> '' or image is not null)
);
create index if not exists messages_channel on public.messages (channel_id, id desc);
create index if not exists messages_dm on public.messages (dm_id, id desc);

create table if not exists public.reactions (
  message_id bigint not null references public.messages on delete cascade,
  user_id uuid not null references public.profiles on delete cascade default auth.uid(),
  emoji text not null check (char_length(emoji) <= 16),
  primary key (message_id, user_id, emoji)
);

create table if not exists public.friends (
  a uuid not null references public.profiles on delete cascade,
  b uuid not null references public.profiles on delete cascade,
  requested_by uuid not null references public.profiles on delete cascade,
  accepted boolean not null default false,
  created_at timestamptz not null default now(),
  check (a < b),
  primary key (a, b)
);

-- ---------- Ayudantes (evitan recursión en las reglas) ----------
create or replace function public.is_member(s uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from members where server_id = s and user_id = auth.uid()) $$;

create or replace function public.is_admin(s uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from members where server_id = s and user_id = auth.uid() and role in ('owner', 'admin')) $$;

create or replace function public.can_see_message(c uuid, d uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select case
     when c is not null then exists (select 1 from channels ch join members m on m.server_id = ch.server_id where ch.id = c and m.user_id = auth.uid())
     else exists (select 1 from dms where id = d and auth.uid() in (a, b))
   end $$;

-- ---------- Seguridad: cada uno ve y toca solo lo suyo ----------
alter table public.profiles enable row level security;
alter table public.servers enable row level security;
alter table public.members enable row level security;
alter table public.channels enable row level security;
alter table public.dms enable row level security;
alter table public.messages enable row level security;
alter table public.reactions enable row level security;
alter table public.friends enable row level security;

drop policy if exists "perfiles visibles" on public.profiles;
create policy "perfiles visibles" on public.profiles for select to authenticated using (true);
drop policy if exists "mi perfil" on public.profiles;
create policy "mi perfil" on public.profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists "editar mi perfil" on public.profiles;
create policy "editar mi perfil" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "ver mis servidores" on public.servers;
create policy "ver mis servidores" on public.servers for select to authenticated using (is_member(id));
drop policy if exists "editar servidor" on public.servers;
create policy "editar servidor" on public.servers for update to authenticated using (is_admin(id));
drop policy if exists "borrar servidor" on public.servers;
create policy "borrar servidor" on public.servers for delete to authenticated using (owner = auth.uid());

drop policy if exists "ver miembros" on public.members;
create policy "ver miembros" on public.members for select to authenticated using (is_member(server_id));
drop policy if exists "salir o echar" on public.members;
create policy "salir o echar" on public.members for delete to authenticated using ((user_id = auth.uid() and role <> 'owner') or (is_admin(server_id) and role = 'member'));

drop policy if exists "ver canales" on public.channels;
create policy "ver canales" on public.channels for select to authenticated using (is_member(server_id));
drop policy if exists "crear canales" on public.channels;
create policy "crear canales" on public.channels for insert to authenticated with check (is_admin(server_id));
drop policy if exists "editar canales" on public.channels;
create policy "editar canales" on public.channels for update to authenticated using (is_admin(server_id));
drop policy if exists "borrar canales" on public.channels;
create policy "borrar canales" on public.channels for delete to authenticated using (is_admin(server_id));

drop policy if exists "ver mis privados" on public.dms;
create policy "ver mis privados" on public.dms for select to authenticated using (auth.uid() in (a, b));

drop policy if exists "leer mensajes" on public.messages;
create policy "leer mensajes" on public.messages for select to authenticated using (can_see_message(channel_id, dm_id));
drop policy if exists "escribir mensajes" on public.messages;
create policy "escribir mensajes" on public.messages for insert to authenticated with check (author = auth.uid() and can_see_message(channel_id, dm_id));
drop policy if exists "editar mis mensajes" on public.messages;
create policy "editar mis mensajes" on public.messages for update to authenticated using (author = auth.uid()) with check (author = auth.uid());
drop policy if exists "borrar mensajes" on public.messages;
create policy "borrar mensajes" on public.messages for delete to authenticated using (
  author = auth.uid() or (channel_id is not null and is_admin((select server_id from channels where id = channel_id))));

drop policy if exists "ver reacciones" on public.reactions;
create policy "ver reacciones" on public.reactions for select to authenticated using (
  exists (select 1 from messages m where m.id = message_id and can_see_message(m.channel_id, m.dm_id)));
drop policy if exists "reaccionar" on public.reactions;
create policy "reaccionar" on public.reactions for insert to authenticated with check (
  user_id = auth.uid() and exists (select 1 from messages m where m.id = message_id and can_see_message(m.channel_id, m.dm_id)));
drop policy if exists "sacar reaccion" on public.reactions;
create policy "sacar reaccion" on public.reactions for delete to authenticated using (user_id = auth.uid());

drop policy if exists "ver amistades" on public.friends;
create policy "ver amistades" on public.friends for select to authenticated using (auth.uid() in (a, b));
drop policy if exists "aceptar amistad" on public.friends;
create policy "aceptar amistad" on public.friends for update to authenticated using (auth.uid() in (a, b) and requested_by <> auth.uid()) with check (auth.uid() in (a, b));
drop policy if exists "borrar amistad" on public.friends;
create policy "borrar amistad" on public.friends for delete to authenticated using (auth.uid() in (a, b));

-- ---------- Acciones (funciones que hacen varias cosas juntas) ----------
create or replace function public.create_server(p_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare s uuid;
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;
  if (select count(*) from servers where owner = auth.uid()) >= 20 then raise exception 'límite de servidores'; end if;
  insert into servers (name, owner) values (trim(p_name), auth.uid()) returning id into s;
  insert into members (server_id, user_id, role) values (s, auth.uid(), 'owner');
  insert into channels (server_id, name, position) values (s, 'general', 0), (s, 'partidas', 1), (s, 'clips', 2);
  return s;
end $$;

create or replace function public.join_server(p_invite text) returns uuid
language plpgsql security definer set search_path = public as $$
declare s uuid;
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;
  select id into s from servers where invite = lower(trim(p_invite));
  if s is null then raise exception 'invitación inválida'; end if;
  insert into members (server_id, user_id) values (s, auth.uid()) on conflict do nothing;
  return s;
end $$;

create or replace function public.open_dm(p_other uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare d uuid; x uuid := least(auth.uid(), p_other); y uuid := greatest(auth.uid(), p_other);
begin
  if auth.uid() is null or p_other = auth.uid() then raise exception 'no válido'; end if;
  insert into dms (a, b) values (x, y) on conflict (a, b) do nothing;
  select id into d from dms where a = x and b = y;
  return d;
end $$;

create or replace function public.add_friend(p_tag text) returns uuid
language plpgsql security definer set search_path = public as $$
declare o uuid; x uuid; y uuid;
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;
  select id into o from profiles where tag = lower(trim(p_tag));
  if o is null then raise exception 'no existe ese código'; end if;
  if o = auth.uid() then raise exception 'sos vos'; end if;
  x := least(auth.uid(), o); y := greatest(auth.uid(), o);
  insert into friends (a, b, requested_by) values (x, y, auth.uid())
    on conflict (a, b) do update set accepted = case when friends.requested_by <> auth.uid() then true else friends.accepted end;
  return o;
end $$;

create or replace function public.set_role(p_server uuid, p_user uuid, p_role text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from servers where id = p_server and owner = auth.uid()) then raise exception 'solo el dueño'; end if;
  if p_role not in ('admin', 'member') then raise exception 'rol inválido'; end if;
  update members set role = p_role where server_id = p_server and user_id = p_user and role <> 'owner';
end $$;

-- ---------- Permisos para la app (solo usuarios con sesión) ----------
grant usage on schema public to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, update, delete on public.servers to authenticated;
grant select, delete on public.members to authenticated;
grant select, insert, update, delete on public.channels to authenticated;
grant select on public.dms to authenticated;
grant select, insert, update (body, edited_at), delete on public.messages to authenticated;
grant select, insert, delete on public.reactions to authenticated;
grant select, update, delete on public.friends to authenticated;
grant execute on function public.create_server(text), public.join_server(text), public.open_dm(uuid), public.add_friend(text), public.set_role(uuid, uuid, text),
  public.is_member(uuid), public.is_admin(uuid), public.can_see_message(uuid, uuid) to authenticated;
revoke all on all tables in schema public from anon;

-- ---------- Tiempo real (mensajes nuevos, reacciones, miembros) ----------
do $$ begin
  begin alter publication supabase_realtime add table public.messages; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.reactions; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.members; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.channels; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.friends; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.profiles; exception when duplicate_object then null; end;
end $$;
alter table public.messages replica identity full;
alter table public.reactions replica identity full;

-- ---------- Imágenes del chat (hasta 8 MB, cada uno sube en su carpeta) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat', 'chat', true, 8388608, array['image/png', 'image/jpeg', 'image/gif', 'image/webp'])
on conflict (id) do nothing;
drop policy if exists "subir imagenes del chat" on storage.objects;
create policy "subir imagenes del chat" on storage.objects for insert to authenticated
  with check (bucket_id = 'chat' and (storage.foldername(name))[1] = auth.uid()::text);
