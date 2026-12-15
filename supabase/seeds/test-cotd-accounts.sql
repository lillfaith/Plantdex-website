-- TEST ONLY. Two dedicated, already-confirmed accounts for the Card of the Day end-to-end run (e2e/cotd.e2e.test.ts). The TEST project sends real confirmation mail, so a
-- disposable sign-up cannot complete. The password is NOT here: only its bcrypt hash is, and the plaintext lives outside the repository. They hold nothing and
-- are removed by test-cotd-accounts.rollback.sql. Re-runnable.
do $$
declare
  u record;
  h text := '$2b$10$olFgKVHGcl3CbNTMKcACGee/YrLMGXy4uqjC5KoPRha1iqSOExxDm';
begin
  for u in select * from (values
    ('c07d0000-0000-4000-8000-000000000001'::uuid, 'cotd-e2e-new@plantdex-test.invalid'),
    ('c07d0000-0000-4000-8000-000000000002'::uuid, 'cotd-e2e-held@plantdex-test.invalid')) as t(id, email)
  loop
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
                            created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current, reauthentication_token, phone_change, phone_change_token)
      values ('00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email, h, now(),
              '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', '', '', '', '', '')
      on conflict (id) do update set encrypted_password = excluded.encrypted_password, email_confirmed_at = now();
    insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
      values (u.id::text, u.id, jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true), 'email', now(), now(), now())
      on conflict (provider_id, provider) do nothing;
  end loop;
end $$;
