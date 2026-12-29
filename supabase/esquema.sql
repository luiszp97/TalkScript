-- Pega este archivo en Supabase > SQL Editor y ejecútalo una vez.
-- Los usuarios los gestiona Supabase Auth (auth.users). El audio no se guarda aquí.

create table public.reuniones (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  inicio timestamptz not null,
  idioma text not null check (idioma in ('es', 'en')),
  duracion_ms integer not null check (duracion_ms >= 0),
  finalizada boolean not null default false,
  -- Lo siguiente lo rellena la transcripción y el análisis.
  titulo text,
  modelo text,
  resumen text,
  conclusiones jsonb not null default '[]',
  puntos jsonb not null default '[]',
  transcripcion jsonb,
  creada timestamptz not null default now(),
  unique (id, user_id)
);

create table public.participantes (
  id uuid primary key default gen_random_uuid(),
  reunion_id uuid not null,
  user_id uuid not null default auth.uid(),
  etiqueta text not null,
  nombre text,
  foreign key (reunion_id, user_id) references public.reuniones (id, user_id) on delete cascade
);

create table public.tareas (
  id uuid primary key default gen_random_uuid(),
  reunion_id uuid not null,
  user_id uuid not null default auth.uid(),
  descripcion text not null,
  responsable text,
  fecha_limite date,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'hecha')),
  confirmada boolean not null default false,
  jira_clave text,
  jira_url text,
  foreign key (reunion_id, user_id) references public.reuniones (id, user_id) on delete cascade
);

-- Cada persona solo ve y modifica lo suyo.
alter table public.reuniones enable row level security;
alter table public.participantes enable row level security;
alter table public.tareas enable row level security;

create policy propias on public.reuniones for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy propios on public.participantes for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy propias on public.tareas for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

revoke all on public.reuniones, public.participantes, public.tareas from anon;
grant select, insert, update, delete on public.reuniones, public.participantes, public.tareas to authenticated;
