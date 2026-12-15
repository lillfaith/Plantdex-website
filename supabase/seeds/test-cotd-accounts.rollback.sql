-- TEST ONLY. Removes the two Card of the Day end-to-end accounts and everything they own (all user tables cascade from auth.users).
delete from auth.users where id in ('c07d0000-0000-4000-8000-000000000001', 'c07d0000-0000-4000-8000-000000000002');
