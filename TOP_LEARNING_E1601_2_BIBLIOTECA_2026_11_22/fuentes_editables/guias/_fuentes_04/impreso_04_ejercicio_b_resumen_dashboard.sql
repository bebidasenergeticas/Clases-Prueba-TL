-- =============================================================================
-- 04 - EJERCICIO B: resumen agregado para un dashboard, sin exponer datos privados
-- Puerto A&M (restaurante ficticio) - SIMULACION ACADEMICA - Top Learning E1601.2
-- Ejecutar DESPUES de 01 y 02. Idempotente (create or replace).
--
-- Idea: el dashboard del negocio NO lee la tabla reservations (tiene owner_id y notas
-- privadas). Llama a una funcion que devuelve SOLO totales por dia.
--  * security definer: la funcion corre con permisos del dueno y lee todas las filas.
--  * search_path vacio: evita que alguien "secuestre" nombres de objetos.
--  * Solo EXECUTE para service_role: el backend del dashboard la llama con la secret
--    key, que vive en variables de entorno del servidor, jamas en el navegador.
-- Probado el 23/11/2026 en PostgreSQL 16.15 local (emulacion). Proyecto real:
-- PENDIENTE.
-- =============================================================================
create or replace function public.resumen_reservas_por_dia()
returns table (fecha date, solicitudes bigint, personas_total bigint)
language sql stable security definer set search_path = '' as $$
  select r.fecha, count(*), sum(r.personas)
  from public.reservations r
  group by r.fecha
  order by r.fecha;
$$;

revoke all on function public.resumen_reservas_por_dia() from public, anon, authenticated;
grant execute on function public.resumen_reservas_por_dia() to service_role;

-- Prueba: como service_role devuelve filas; como authenticated, "permission denied".
