-- Nexo chat, parte 6: decoración del perfil.
-- Marco de la foto, efecto del nombre, tema y efectos de la tarjeta, insignia.
-- Hace falta haber corrido antes chat.sql y chat2.sql.
-- Pegalo entero en Supabase → SQL Editor → New query → Run. Se puede correr más de una vez.

alter table public.profiles add column if not exists deco jsonb;

-- Que sea un objeto chico: lo que se elige de las listas de Nexo, nada más
alter table public.profiles drop constraint if exists profiles_deco_ok;
alter table public.profiles add constraint profiles_deco_ok check (
  deco is null or (jsonb_typeof(deco) = 'object' and octet_length(deco::text) <= 400)
);

-- Permiso para que cada uno pueda cambiar su propia decoración
-- (la tabla da permisos de edición columna por columna).
grant update (deco) on public.profiles to authenticated;
