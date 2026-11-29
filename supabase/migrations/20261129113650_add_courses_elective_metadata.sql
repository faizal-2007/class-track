alter table public.courses
  add column if not exists elective_group text,
  add column if not exists elective_options jsonb not null default '[]'::jsonb;

create table if not exists public.program_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  program text not null check (program in ('ALL', 'CSE', 'AIML')),
  academic_year varchar(20) not null,
  file_name text not null,
  file_size_bytes bigint not null check (file_size_bytes > 0),
  storage_path text not null unique,
  description text,
  uploaded_by uuid not null references public.profiles(id) on delete restrict,
  uploaded_at timestamptz not null default now()
);

grant select, insert, delete on public.program_documents to authenticated;

alter table public.program_documents enable row level security;

create policy "Authenticated users read program documents"
  on public.program_documents for select to authenticated
  using (true);

create policy "Program managers upload program documents"
  on public.program_documents for insert to authenticated
  with check (
    uploaded_by = (select auth.uid())
    and exists (
      select 1 from public.profiles
      where id = (select auth.uid())
        and role in ('admin', 'program_manager')
    )
  );

create policy "Program managers delete program documents"
  on public.program_documents for delete to authenticated
  using (
    exists (
      select 1 from public.profiles
      where id = (select auth.uid())
        and role in ('admin', 'program_manager')
    )
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('classtrack-program-structures', 'classtrack-program-structures', false, 26214400, array['application/pdf'])
on conflict (id) do nothing;

do $$
begin
  if exists (
    select 1 from storage.buckets
    where id = 'classtrack-program-structures' and public = true
  ) then
    raise exception 'The Class Track program structure bucket must be private.';
  end if;
end;
$$;

create policy "Authenticated users read program structure files"
  on storage.objects for select to authenticated
  using (bucket_id = 'classtrack-program-structures');

create policy "Program managers upload program structure files"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'classtrack-program-structures'
    and exists (
      select 1 from public.profiles
      where id = (select auth.uid())
        and role in ('admin', 'program_manager')
    )
  );

create policy "Program managers delete program structure files"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'classtrack-program-structures'
    and exists (
      select 1 from public.profiles
      where id = (select auth.uid())
        and role in ('admin', 'program_manager')
    )
  );
