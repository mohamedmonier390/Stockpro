create or replace function public.update_company_member_access(target_company uuid, member_user uuid, member_role text, member_permissions jsonb)
returns boolean language plpgsql security definer set search_path=public,auth as $$
declare actor_role text; target_role text;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 if not public.is_company_admin(target_company) then raise exception 'Admin permission required'; end if;
 select role into actor_role from public.company_members where company_id=target_company and user_id=auth.uid();
 select role into target_role from public.company_members where company_id=target_company and user_id=member_user;
 if target_role is null then raise exception 'Member not found'; end if;
 if target_role='owner' then raise exception 'Owner access cannot be changed'; end if;
 if actor_role='admin' and target_role='admin' then raise exception 'Admins cannot edit another admin'; end if;
 if member_role not in ('admin','manager','staff') then raise exception 'Invalid role'; end if;
 if actor_role<>'owner' and member_role='admin' then raise exception 'Only owner can assign admin role'; end if;
 if member_permissions is null or jsonb_typeof(member_permissions)<>'array' then raise exception 'Permissions must be an array'; end if;
 update public.company_members set role=member_role,permissions=member_permissions where company_id=target_company and user_id=member_user;
 return true;
end; $$;
revoke all on function public.update_company_member_access(uuid,uuid,text,jsonb) from public,anon;
grant execute on function public.update_company_member_access(uuid,uuid,text,jsonb) to authenticated;