-- Name guests in the activity log. The app sends the name a guest typed as a
-- base64 request header; signed-in actors are resolved as before.
create or replace function public.record_group_activity(
  p_group_id uuid,
  p_actor_user_id uuid,
  p_event_type text,
  p_subject_id uuid,
  p_metadata jsonb
)
returns bigint
language plpgsql
set search_path = ''
as $$
declare
  v_actor_member_id uuid;
  v_actor_name text;
  v_guest_name text;
  v_event_id bigint;
begin
  if p_actor_user_id is null then
    begin
      v_guest_name := btrim(convert_from(decode(
        current_setting('request.headers', true)::json ->> 'x-splithero-guest-name',
        'base64'
      ), 'utf8'));
    exception when others then
      -- A missing or malformed header must never block the change itself.
      v_guest_name := null;
    end;

    v_actor_name := case
      when nullif(v_guest_name, '') is null then 'A guest using the shared link'
      else left(v_guest_name, 40) || ' (guest)'
    end;
  else
    select
      member.id,
      coalesce(
        nullif(btrim(profile.display_name), ''),
        nullif(btrim(member.name), '')
      )
    into v_actor_member_id, v_actor_name
    from public.members as member
    left join public.profiles as profile on profile.id = member.user_id
    where member.group_id = p_group_id and member.user_id = p_actor_user_id
    limit 1;

    if v_actor_name is null then
      select nullif(btrim(profile.display_name), '')
      into v_actor_name
      from public.profiles as profile
      where profile.id = p_actor_user_id;
    end if;

    v_actor_name := coalesce(v_actor_name, 'A group member');
  end if;

  insert into public.group_activity_events (
    group_id,
    actor_user_id,
    actor_member_id,
    actor_name_snapshot,
    event_type,
    subject_id,
    metadata
  )
  values (
    p_group_id,
    p_actor_user_id,
    v_actor_member_id,
    left(v_actor_name, 80),
    p_event_type,
    p_subject_id,
    coalesce(p_metadata, '{}'::jsonb)
  )
  returning id into v_event_id;

  return v_event_id;
end;
$$;

revoke all on function public.record_group_activity(uuid, uuid, text, uuid, jsonb)
  from public, anon, authenticated, service_role;
