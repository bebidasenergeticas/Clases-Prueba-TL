-- =============================================================================
-- 05 - ACTIVIDAD COMPLEMENTARIA: importar un CSV a una tabla de catalogo DEMO
-- Puerto A&M (restaurante ficticio) - SIMULACION ACADEMICA - Top Learning E1601.2
-- Ejecutar en una tabla de PRUEBA, nunca en una de produccion. Idempotente.
--
-- Las restricciones (llave primaria, tipo numerico, check) protegen la importacion:
--  * id repetido            -> error 23505 (duplicate key)
--  * precio que no es numero -> error 22P02 (invalid input syntax)
--  * precio negativo         -> error 23514 (check violation)
-- La importacion del panel corre como el rol dueno: NO pasa por RLS, pero SI aplican
-- las restricciones de la tabla. Probado con \copy en PostgreSQL 16.15 local,
-- 23/11/2026.
-- Importacion desde el panel de Supabase: PENDIENTE DE COMPROBAR.
-- =============================================================================
create table if not exists public.catalogo_demo (
  id         text primary key check (id ~ '^PAM-[A-Z][0-9]{2}$'),
  nombre     text not null check (char_length(nombre) between 1 and 120),
  categoria  text not null check (char_length(categoria) between 1 and 40),
  precio_mxn numeric(10,2) not null check (precio_mxn >= 0)
);

alter table public.catalogo_demo enable row level security;
revoke all on table public.catalogo_demo from anon, authenticated;
grant select on table public.catalogo_demo to authenticated;
grant select, insert, update, delete on table public.catalogo_demo to service_role;

drop policy if exists catalogo_demo_lectura on public.catalogo_demo;
create policy catalogo_demo_lectura on public.catalogo_demo
  for select to authenticated using (true);
