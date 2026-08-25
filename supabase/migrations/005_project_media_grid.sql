-- Existing rows remain full-width. Only media explicitly configured in the CMS
-- receive a grid value greater than 1.
alter table public.project_images
  add column if not exists grid_columns smallint not null default 1
  check (grid_columns between 1 and 4);

