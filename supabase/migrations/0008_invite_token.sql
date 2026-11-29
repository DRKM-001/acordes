-- Postgres encode() has no 'base64url' format; the old default errored on every insert,
-- so invite links were never created. 18 random bytes -> 24 url-safe chars, no padding.
alter table public.org_invites
  alter column token set default translate(encode(gen_random_bytes(18), 'base64'), '+/', '-_');
