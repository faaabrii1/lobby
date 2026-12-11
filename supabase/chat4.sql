-- Nexo chat, parte 4: hilos, mensajes reenviados, invitaciones a jugar y canales de voz con nombre.
-- Hace falta haber corrido antes chat.sql, chat2.sql y chat3.sql.
-- Pegalo entero en Supabase → SQL Editor → New query → Run. Se puede correr más de una vez.

-- ---------- Columnas nuevas ----------
alter table public.messages add column if not exists thread_of bigint references public.messages on delete cascade;
alter table public.messages add column if not exists fwd jsonb;
alter table public.messages add column if not exists gamecard jsonb;
create index if not exists messages_thread on public.messages (thread_of) where thread_of is not null;

alter table public.messages drop constraint if exists messages_has_content;
alter table public.messages add constraint messages_has_content check (
  body <> '' or image is not null or file is not null or poll is not null or invite is not null
  or call is not null or sys is not null or gamecard is not null);
alter table public.messages drop constraint if exists messages_extra_size;
alter table public.messages add constraint messages_extra_size check (
  pg_column_size(coalesce(fwd, '{}'::jsonb)) < 2000 and pg_column_size(coalesce(gamecard, '{}'::jsonb)) < 4000);

alter table public.channels add column if not exists kind text not null default 'text';
alter table public.channels drop constraint if exists channels_kind_ok;
alter table public.channels add constraint channels_kind_ok check (kind in ('text', 'voice'));

-- ---------- Hilos: la respuesta va en el mismo chat que el mensaje original, y no hay hilos dentro de hilos ----------
create or replace function public.thread_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare pc uuid; pd uuid; pt bigint;
begin
  if new.thread_of is null then return new; end if;
  select channel_id, dm_id, thread_of into pc, pd, pt from messages where id = new.thread_of;
  if not found then raise exception 'ese mensaje ya no existe'; end if;
  if pt is not null then raise exception 'no se puede abrir un hilo dentro de otro hilo'; end if;
  if pc is distinct from new.channel_id or pd is distinct from new.dm_id then raise exception 'el hilo es de otro chat'; end if;
  return new;
end $$;
drop trigger if exists thread_guard on public.messages;
create trigger thread_guard before insert on public.messages for each row execute function public.thread_guard();

-- Cuántas respuestas tiene cada hilo (respeta quién puede ver qué)
create or replace function public.thread_counts(p_ids bigint[]) returns table (id bigint, n int, last_at timestamptz)
language sql stable set search_path = public as
$$ select thread_of, count(*)::int, max(created_at) from messages where thread_of = any(p_ids) group by thread_of $$;

-- ---------- Los canales de voz no tienen mensajes ----------
create or replace function public.voice_no_msgs() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.channel_id is not null and exists (select 1 from channels where id = new.channel_id and kind = 'voice') then
    raise exception 'en un canal de voz no se escribe';
  end if;
  return new;
end $$;
drop trigger if exists voice_no_msgs on public.messages;
create trigger voice_no_msgs before insert on public.messages for each row execute function public.voice_no_msgs();

grant execute on function public.thread_counts(bigint[]) to authenticated;
revoke all on all tables in schema public from anon;
