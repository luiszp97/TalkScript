-- Guarda qué tareas ya se enviaron a Jira, para no duplicarlas. Ejecutar una vez.
alter table public.tareas
  add column if not exists jira_clave text,
  add column if not exists jira_url text;
