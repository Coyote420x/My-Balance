-- ============================================================================
-- MY BALANCE · SCRIPT DE BLINDAJE DE SEGURIDAD (SUPABASE POSTGRES + STORAGE)
-- Ejecutar completo en: Supabase Dashboard -> SQL Editor -> Run
-- ============================================================================

-- 1. ROW LEVEL SECURITY (RLS) EN mybalance_state (Finanzas, pedidos, clientes)
alter table if exists public.mybalance_state enable row level security;

drop policy if exists "mybalance_state_select_own" on public.mybalance_state;
create policy "mybalance_state_select_own"
on public.mybalance_state
for select
to authenticated
using (auth.uid()::text = id::text);

drop policy if exists "mybalance_state_insert_own" on public.mybalance_state;
create policy "mybalance_state_insert_own"
on public.mybalance_state
for insert
to authenticated
with check (
  auth.uid()::text = id::text
  and octet_length(coalesce(data::text, '')) <= 524288
);

drop policy if exists "mybalance_state_update_own" on public.mybalance_state;
create policy "mybalance_state_update_own"
on public.mybalance_state
for update
to authenticated
using (auth.uid()::text = id::text)
with check (
  auth.uid()::text = id::text
  and octet_length(coalesce(data::text, '')) <= 524288
);

drop policy if exists "mybalance_state_delete_own" on public.mybalance_state;
create policy "mybalance_state_delete_own"
on public.mybalance_state
for delete
to authenticated
using (auth.uid()::text = id::text);

-- 2. ROW LEVEL SECURITY EN usuarios_registrados (Cierra lectura pública)
alter table if exists public.usuarios_registrados enable row level security;

drop policy if exists "usuarios_select_own" on public.usuarios_registrados;
create policy "usuarios_select_own"
on public.usuarios_registrados
for select
to authenticated
using (auth.uid()::text = id::text);

drop policy if exists "usuarios_insert_own" on public.usuarios_registrados;
create policy "usuarios_insert_own"
on public.usuarios_registrados
for insert
to authenticated
with check (auth.uid()::text = id::text);

drop policy if exists "usuarios_update_own" on public.usuarios_registrados;
create policy "usuarios_update_own"
on public.usuarios_registrados
for update
to authenticated
using (auth.uid()::text = id::text)
with check (auth.uid()::text = id::text);

-- 3. FUNCIONES RPC SEGURAS PARA LOGIN Y DISPONIBILIDAD SIN EXPONER LA TABLA
create or replace function public.resolve_login_identifier(p_identifier text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_raw text := trim(coalesce(p_identifier, ''));
  v_clean text := lower(regexp_replace(v_raw, '\s+', '', 'g'));
  v_digits text := regexp_replace(v_raw, '\D', '', 'g');
  v_email text;
begin
  if v_raw = '' then
    return null;
  end if;

  if position('@' in v_raw) > 0 then
    return lower(v_raw);
  end if;

  select correo into v_email
  from public.usuarios_registrados
  where lower(nombre_usuario) = v_clean
  limit 1;

  if v_email is not null then
    return v_email;
  end if;

  select correo into v_email
  from public.usuarios_registrados
  where telefono = v_raw
  limit 1;

  if v_email is not null then
    return v_email;
  end if;

  if length(v_digits) >= 7 then
    select correo into v_email
    from public.usuarios_registrados
    where regexp_replace(coalesce(telefono, ''), '\D', '', 'g') like '%' || v_digits
    limit 1;
  end if;

  return v_email;
end;
$$;

grant execute on function public.resolve_login_identifier(text) to anon, authenticated;

create or replace function public.check_credentials_availability(
  p_email text default null,
  p_phone text default null,
  p_username text default null
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user text := lower(regexp_replace(trim(coalesce(p_username, '')), '\s+', '', 'g'));
  v_email text := lower(trim(coalesce(p_email, '')));
  v_phone text := trim(coalesce(p_phone, ''));
begin
  if v_user <> '' and exists (
    select 1 from public.usuarios_registrados where lower(nombre_usuario) = v_user
  ) then
    return 'Ese nombre de usuario ya está en uso. Elige otro.';
  end if;

  if v_phone <> '' and exists (
    select 1 from public.usuarios_registrados where telefono = v_phone
  ) then
    return 'Ese número de teléfono ya está registrado en otra cuenta.';
  end if;

  if v_email <> '' and exists (
    select 1 from public.usuarios_registrados where lower(correo) = v_email
  ) then
    return 'Ese correo electrónico ya está registrado.';
  end if;

  return null;
end;
$$;

grant execute on function public.check_credentials_availability(text, text, text) to anon, authenticated;

-- 4. BLINDAJE DE CATÁLOGO PÚBLICO QR (Lectura pública, escritura SOLO del dueño)
alter table if exists public.public_catalogs enable row level security;

drop policy if exists "public_catalogs_read_all" on public.public_catalogs;
create policy "public_catalogs_read_all"
on public.public_catalogs
for select
to anon, authenticated
using (true);

drop policy if exists "public_catalogs_insert_own" on public.public_catalogs;
create policy "public_catalogs_insert_own"
on public.public_catalogs
for insert
to authenticated
with check (
  auth.uid()::text = user_id::text
  and octet_length(coalesce(items::text, '')) <= 1048576
);

drop policy if exists "public_catalogs_update_own" on public.public_catalogs;
create policy "public_catalogs_update_own"
on public.public_catalogs
for update
to authenticated
using (auth.uid()::text = user_id::text)
with check (
  auth.uid()::text = user_id::text
  and octet_length(coalesce(items::text, '')) <= 1048576
);

drop policy if exists "public_catalogs_delete_own" on public.public_catalogs;
create policy "public_catalogs_delete_own"
on public.public_catalogs
for delete
to authenticated
using (auth.uid()::text = user_id::text);

-- 5. BLINDAJE DEL BUCKET DE FOTOS (catalog-images: solo tu propia carpeta)
drop policy if exists "catalog_images_public_read" on storage.objects;
create policy "catalog_images_public_read"
on storage.objects
for select
to public
using (bucket_id = 'catalog-images');

drop policy if exists "catalog_images_owner_write" on storage.objects;
create policy "catalog_images_owner_write"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'catalog-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "catalog_images_owner_update" on storage.objects;
create policy "catalog_images_owner_update"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'catalog-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "catalog_images_owner_delete" on storage.objects;
create policy "catalog_images_owner_delete"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'catalog-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);
