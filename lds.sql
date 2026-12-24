-- LDS neu gedacht: die fertige Karte liegt hier, lesen und ändern darf nur das Konto Pan.
-- Einmal im Supabase-Projekt „Privat“ im SQL-Editor ausführen.
create table if not exists public.lds_karte (
  id    int primary key check (id = 1),
  html  text not null,
  stand timestamptz not null default now()
);
alter table public.lds_karte enable row level security;
revoke all on public.lds_karte from anon;
drop policy if exists lds_karte_pan on public.lds_karte;
create policy lds_karte_pan on public.lds_karte
  for all to authenticated
  using ((auth.jwt() ->> 'email') = 'pan@haushalt.local')
  with check ((auth.jwt() ->> 'email') = 'pan@haushalt.local');
grant select, insert, update on public.lds_karte to authenticated;
