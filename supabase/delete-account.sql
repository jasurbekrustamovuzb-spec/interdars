-- Akkauntni o'chirishda AI limit hisoblagichlaridagi foydalanuvchi yozuvlarini ham tozalaydi.
-- Supabase → SQL Editor'da bir marta ishga tushiring. Funksiya faqat server (service_role) chaqira oladi.
create or replace function public.delete_user_data(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user_id is null then return; end if;
  delete from public.ai_test_usage
  where window_type = 'user_day' and bucket_key = p_user_id::text;
end;
$$;

revoke all on function public.delete_user_data(uuid) from public, anon, authenticated;
grant execute on function public.delete_user_data(uuid) to service_role;
