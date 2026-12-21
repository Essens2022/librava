-- Files moved to Cloudflare R2 (cloudflare/files-worker.js). The worker asks this question, as the signed-in visitor,
-- before handing out a private file: the same rule the old Storage policy "librava buyers read book files" used.
create or replace function public.can_read_file(p_bucket text, p_path text)
returns boolean language sql stable security definer set search_path = public as $$
  select case
    when p_bucket in ('covers', 'samples') then true
    when public.is_admin() then true
    when p_bucket = 'books' then exists (
      select 1 from purchases p join books b on b.id = p.book_id
      where p.user_id = auth.uid() and b.file_path = p_path)
    else false end;
$$;
revoke all on function public.can_read_file(text, text) from public;
grant execute on function public.can_read_file(text, text) to anon, authenticated;
