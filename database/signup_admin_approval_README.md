Apply signup_admin_approval.sql in Supabase SQL Editor after signup_demographics.sql, then deploy login.html and admin-management.html together.

Email verification creates a pending staff account. The signup success popup asks the user to wait for admin approval. Existing login checks block pending and rejected accounts. In User Management, click Review and choose Approve or Reject. Approved accounts must also be active to sign in. Existing accounts are unchanged; admin-created accounts retain their current behavior.
