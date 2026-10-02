-- Bootstrap helper. Create the user first (Dashboard > Authentication > Users >
-- Add user, with "Auto Confirm User" checked). The handle_new_user trigger
-- inserts a driver row; this promotes it to manager.
--
-- Replace the email, then run in the SQL editor.

update public."Profile"
set
  role = 'manager',
  first_name = coalesce(first_name, 'Acme'),
  last_name = coalesce(last_name, 'Owner')
where
  email = 'manager@example.com';
