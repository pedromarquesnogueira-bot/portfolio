alter table public.site_settings
  add column if not exists portfolio_selection jsonb
  check (
    jsonb_typeof(portfolio_selection) = 'object'
    and jsonb_typeof(portfolio_selection->'home') = 'array'
    and jsonb_typeof(portfolio_selection->'works') = 'array'
  );
