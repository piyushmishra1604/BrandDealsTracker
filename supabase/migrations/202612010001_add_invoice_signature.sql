-- Adds an optional signature image (PNG/JPEG data URL) to the creator profile and as a snapshot on public.invoices.
begin;

alter table public.profile
  add column if not exists "signatureImage" text check ("signatureImage" is null or char_length("signatureImage") <= 300000);

alter table public.invoices
  add column if not exists "signatureImage" text check ("signatureImage" is null or char_length("signatureImage") <= 300000);

commit;
