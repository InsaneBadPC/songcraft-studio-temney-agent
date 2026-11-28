alter table public.sc_songs
  add column if not exists manual_finished_at timestamptz null,
  add column if not exists library_deleted_at timestamptz null;

create index if not exists sc_songs_library_visible_idx
  on public.sc_songs (user_id, library_deleted_at)
  where library_deleted_at is null;
