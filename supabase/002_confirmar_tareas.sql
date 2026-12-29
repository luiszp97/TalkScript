-- Para proyectos creados con la primera versión de esquema.sql. Ejecutar una vez.
alter table public.tareas add column if not exists confirmada boolean not null default false;
