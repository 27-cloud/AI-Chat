-- Add created_at for time grouping in sidebar.
alter table "chats"
  add column if not exists "created_at" timestamptz not null default now();

create index if not exists "chats_user_pinned_created_idx"
  on "chats" ("user_id", "pinned", "created_at" desc, "id" desc);

