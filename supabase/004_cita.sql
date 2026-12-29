-- Guarda la frase de la reunión de la que sale cada tarea. Ejecutar una vez.
alter table public.tareas
  add column if not exists cita text;
