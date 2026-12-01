create or replace function public.is_password_change_pending()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.status in ('pending', 'active')
      and p.must_change_password
  );
$$;

create or replace function public.handle_password_changed()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_must_change_password boolean :=
    coalesce((new.raw_app_meta_data ->> 'must_change_password')::boolean, false);
begin
  update public.profiles
  set
    status = case
      when status = 'pending'
        and must_change_password
        and not v_must_change_password
        then 'active'::public.profile_status
      else status
    end,
    must_change_password = v_must_change_password
  where id = new.id
    and (
      must_change_password is distinct from v_must_change_password
      or (
        status = 'pending'
        and must_change_password
        and not v_must_change_password
      )
    );

  return null;
end;
$$;

update public.profiles
set status = 'pending'
where status = 'active'
  and must_change_password;

create or replace function public.provision_user(
  p_user_id uuid,
  p_role text,
  p_member_number text default null,
  p_document_number text default null
)
returns void
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_role_id uuid;
  v_profile_status public.profile_status;
  v_must_change_password boolean;
begin
  if auth.uid() is null or not public.has_permission('users.manage') then
    raise exception 'No tienes permiso para crear usuarios'
      using errcode = '42501';
  end if;

  if p_role is null or p_role not in ('admin', 'member') then
    raise exception 'El rol seleccionado no es válido'
      using errcode = '23514';
  end if;

  if (p_role = 'admin' and not public.has_permission('roles.manage'))
     or (p_role = 'member' and not public.has_permission('members.manage')) then
    raise exception 'No tienes permiso para asignar el rol seleccionado'
      using errcode = '42501';
  end if;

  select r.id
  into v_role_id
  from public.roles r
  where r.code = p_role
    and r.is_active;

  if v_role_id is null then
    raise exception 'El rol de sistema no existe o no está activo'
      using errcode = '23505';
  end if;

  select p.status, p.must_change_password
  into v_profile_status, v_must_change_password
  from public.profiles p
  where p.id = p_user_id;

  if not found then
    raise exception 'No existe el perfil pendiente'
      using errcode = '23505';
  end if;

  if v_profile_status <> 'pending' or not v_must_change_password
     or exists (select 1 from public.user_roles ur where ur.user_id = p_user_id)
     or public.has_member_record(p_user_id) then
    raise exception 'El perfil ya fue provisionado'
      using errcode = '23505';
  end if;

  if p_role = 'admin' then
    if p_member_number is not null or p_document_number is not null then
      raise exception 'Un administrador no puede recibir datos de socio'
        using errcode = '23514';
    end if;

    insert into public.user_roles (user_id, role_id)
    values (p_user_id, v_role_id);
  else
    if p_member_number is null
       or length(btrim(p_member_number)) not between 1 and 30
       or p_document_number is null
       or length(btrim(p_document_number)) not between 6 and 20 then
      raise exception 'Los datos del socio no son válidos'
        using errcode = '23514';
    end if;

    perform public.register_member(
      p_user_id,
      btrim(p_member_number),
      btrim(p_document_number)
    );
  end if;
end;
$$;
