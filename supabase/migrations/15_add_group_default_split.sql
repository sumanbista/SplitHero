alter table public.groups
  add column default_split jsonb,
  add constraint groups_default_split_check
    check (default_split is null or jsonb_typeof(default_split) = 'object');

comment on column public.groups.default_split is
  'Optional split that new expenses start from. Written only by Server Actions.';
