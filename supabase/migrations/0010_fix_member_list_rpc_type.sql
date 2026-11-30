-- Fix list_company_members RPC result mismatch: auth.users.email is varchar, while the RPC contract returns text.
create or replace function public.list_company_members(target_company uuid)
returns table(user_id uuid, email text, role text, permissions jsonb, created_at timestamptz)
language plpgsql
security definer
set search_path=public,auth
as $$
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 if not public.is_company_admin(target_company) then raise exception 'Admin permission required'; end if;
 return query
 select m.user_id, u.email::text, m.role::text, m.permissions, m.created_at
 from public.company_members m
 join auth.users u on u.id=m.user_id
 where m.company_id=target_company
 order by m.created_at;
end;
$$;
revoke all on function public.list_company_members(uuid) from public,anon;
grant execute on function public.list_company_members(uuid) to authenticated;
