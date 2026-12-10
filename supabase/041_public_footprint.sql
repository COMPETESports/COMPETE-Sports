-- 041_public_footprint.sql
-- ---------------------------------------------------------------------
-- An organizer's digital footprint on their public page (Tom, 10 Dec
-- 2026): website, Facebook, Instagram, TikTok and email, in place of the
-- Venues list. Example: SSOVA.
--
-- Socials are public by nature, so the ones staff record under "Digital
-- presence" (organizer_private.instagram / facebook / tiktok) now show on
-- the public page; a claimed organizer's own links still win.
--
-- Email is different: CRM contact details stay private unless someone
-- chooses to show them. So:
--   1. organizer_private.show_email_public — staff tick "show on the
--      public page" for the Email in Digital presence.
--   2. host_profiles.tiktok_url — a claimed organizer can add TikTok
--      beside Instagram and Facebook (they already choose show_email).
--
-- Safe to run twice.
--
-- NOTE: player profile round two moves to 042.

set lock_timeout = '5s';

alter table organizer_private
  add column if not exists show_email_public boolean not null default false;

comment on column organizer_private.show_email_public is
  'Staff chose to show organizer_private.email on the public organizer page (041). False = private, the default.';

alter table host_profiles
  add column if not exists tiktok_url text;
