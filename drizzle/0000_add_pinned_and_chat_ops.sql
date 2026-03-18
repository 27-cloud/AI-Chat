-- Add pinned support & ensure safe deletes.
-- Run via your preferred migration method (drizzle-kit or Supabase SQL editor).

alter table "chats"
  add column if not exists "pinned" boolean not null default false;

-- Helpful index for sidebar ordering (optional)
create index if not exists "chats_user_pinned_id_idx"
  on "chats" ("user_id", "pinned", "id" desc);

-- Ensure messages.chat_id has FK (already in schema) but add on delete cascade if needed.
-- NOTE: If you already have a FK, you may need to drop & recreate it; adjust to your DB state.
