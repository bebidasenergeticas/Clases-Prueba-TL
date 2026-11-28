-- ---------- Pedidos DEMO ----------
create table if not exists public.orders (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null default auth.uid()
                  references auth.users (id) on delete cascade,
  conversation_id uuid references public.conversations (id) on delete set null,
  estado          text not null default 'solicitud_demo'
                  check (estado in ('solicitud_demo', 'confirmado', 'cancelado')),
  total           numeric(10,2) not null default 0 check (total >= 0),
  created_at      timestamptz not null default now()
);

create table if not exists public.order_items (
  id              uuid primary key default gen_random_uuid(),
  order_id        uuid not null references public.orders (id) on delete cascade,
  producto        text not null check (char_length(producto) between 1 and 120),
  cantidad        integer not null check (cantidad between 1 and 100),
  precio_unitario numeric(10,2) not null check (precio_unitario >= 0),
  created_at      timestamptz not null default now()
);

-- ---------- Reservas DEMO ----------
create table if not exists public.reservations (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null default auth.uid()
                  references auth.users (id) on delete cascade,
  conversation_id uuid references public.conversations (id) on delete set null,
  personas        integer not null check (personas between 1 and 20),
  fecha           date not null,
  hora            time not null,
  notas           text check (notas is null or char_length(notas) <= 500),
  estado          text not null default 'solicitud_demo'
                  check (estado in ('solicitud_demo', 'confirmado', 'cancelado')),
  created_at      timestamptz not null default now()
);

-- ---------- Indices (las politicas RLS filtran por estas columnas) ----------
create index if not exists orders_owner_idx
  on public.orders (owner_id, created_at desc);
create index if not exists order_items_order_idx     on public.order_items (order_id);
create index if not exists reservations_owner_idx
  on public.reservations (owner_id, fecha);
create index if not exists orders_conversation_idx   on public.orders (conversation_id);
create index if not exists reservations_conv_idx
  on public.reservations (conversation_id);

-- ---------- updated_at de la conversacion al llegar un mensaje ----------
-- SECURITY DEFINER + search_path vacio: el usuario no tiene permiso UPDATE sobre
-- conversations, pero el trigger si puede tocar updated_at. Sin EXECUTE para clientes.
create or replace function public.tg_touch_conversation() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.conversations set updated_at = now() where id = new.conversation_id;
  return new;
end $$;
revoke all on function public.tg_touch_conversation() from public, anon, authenticated;

drop trigger if exists messages_touch_conversation on public.messages;
create trigger messages_touch_conversation
  after insert on public.messages
  for each row execute function public.tg_touch_conversation();

-- ---------- Retencion: funcion SOLO para servidor/administrador ----------
-- Borra conversaciones (y sus mensajes por ON DELETE CASCADE) sin actividad en N dias.
-- No es invocable por anon/authenticated (REVOKE). Programarla con pg_cron es OPCIONAL
-- y PENDIENTE DE COMPROBAR en la interfaz (docs:
-- https://supabase.com/docs/guides/cron).
create or replace function public.purgar_conversaciones_antiguas(dias integer)
returns integer language plpgsql security invoker set search_path = '' as $$
declare n integer;
begin
  if dias is null or dias < 1 then
    raise exception 'dias debe ser >= 1';
  end if;
  delete from public.conversations
   where updated_at < now() - make_interval(days => dias);
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.purgar_conversaciones_antiguas(integer)
  from public, anon, authenticated;
grant execute on function public.purgar_conversaciones_antiguas(integer) to service_role;
