-- Keep the existing ordered gallery table and extend it with text blocks.
-- Existing rows remain media items and retain their current order and grid.
alter table public.project_images
  alter column image_url drop not null,
  add column if not exists item_type text not null default 'media'
    check (item_type in ('media', 'text')),
  add column if not exists title text,
  add column if not exists description text;

alter table public.project_images
  drop constraint if exists project_images_item_content_check;

alter table public.project_images
  add constraint project_images_item_content_check check (
    (item_type = 'media' and image_url is not null)
    or item_type = 'text'
  );
