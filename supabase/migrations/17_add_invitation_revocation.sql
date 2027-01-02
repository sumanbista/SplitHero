alter table public.group_activity_events
  drop constraint group_activity_events_event_type_check;

alter table public.group_activity_events
  add constraint group_activity_events_event_type_check
    check (event_type in (
      'group.created',
      'group.renamed',
      'group.description_updated',
      'group.access_changed',
      'group.archived',
      'group.restored',
      'member.added',
      'member.renamed',
      'member.archived',
      'member.restored',
      'member.removed',
      'expense.created',
      'expense.updated',
      'expense.deleted',
      'settlement.recorded',
      'invitation.sent',
      'invitation.accepted',
      'invitation.declined',
      'invitation.revoked'
    ));

create or replace function public.revoke_group_invitation_with_activity(
  p_group_id uuid,
  p_invitation_id uuid,
  p_actor_user_id uuid
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group public.groups%rowtype;
  v_invitation public.group_invitations%rowtype;
  v_member_name text;
begin
  -- The group row is deliberately not locked. Accepting locks the invitation and
  -- then needs a key share on the group, so locking both here could deadlock.
  select * into v_group
  from public.groups
  where id = p_group_id;

  if not found then
    return 'missing';
  end if;

  if p_actor_user_id is null
    or v_group.created_by_user_id is distinct from p_actor_user_id then
    return 'forbidden';
  end if;

  if v_group.archived_at is not null then
    return 'archived';
  end if;

  select * into v_invitation
  from public.group_invitations
  where id = p_invitation_id and group_id = p_group_id
  for update;

  if not found then
    return 'missing';
  end if;

  if v_invitation.status = 'revoked' then
    return 'revoked';
  end if;

  if v_invitation.status <> 'pending' then
    return 'not_pending';
  end if;

  update public.group_invitations
  set status = 'revoked', responded_at = now()
  where id = v_invitation.id;

  if v_invitation.invited_member_id is not null then
    select name into v_member_name
    from public.members
    where id = v_invitation.invited_member_id;
  end if;

  perform public.record_group_activity(
    p_group_id,
    p_actor_user_id,
    'invitation.revoked',
    v_invitation.id,
    jsonb_strip_nulls(jsonb_build_object(
      'role', v_invitation.role,
      'linkedMemberName', v_member_name
    ))
  );

  return 'revoked';
end;
$$;

revoke all on function public.revoke_group_invitation_with_activity(uuid, uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.revoke_group_invitation_with_activity(uuid, uuid, uuid)
  to service_role;
