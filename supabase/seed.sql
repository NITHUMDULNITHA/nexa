-- =============================================================================
-- NEXA TV — Seed Data (Categories, Countries, and Official 11 Starter Channels)
-- =============================================================================
-- Stream URLs intentionally use RFC 2606 `.invalid` placeholder URLs until
-- authorized HLS (.m3u8) streaming URLs are supplied via the Admin Dashboard.
-- =============================================================================

insert into public.categories (name, slug)
values
  ('Sri Lankan', 'sri-lankan'),
  ('International', 'international')
on conflict (name) do nothing;

insert into public.countries (name, code)
values
  ('Sri Lanka', 'LK'),
  ('United Kingdom', 'GB'),
  ('United States', 'US'),
  ('Qatar', 'QA'),
  ('Germany', 'DE'),
  ('France', 'FR')
on conflict (name) do nothing;

insert into public.channels (name, logo_url, stream_url, country, category, is_active, description, accent_color)
values
  -- Sri Lankan Channels
  (
    'Sirasa TV',
    '',
    'https://placeholder.invalid/sirasa-tv/live.m3u8',
    'Sri Lanka',
    'Sri Lankan',
    true,
    'Flagship Sri Lankan entertainment, news, reality programming, and live events.',
    '#1d8eff'
  ),
  (
    'Hiru TV',
    '',
    'https://placeholder.invalid/hiru-tv/live.m3u8',
    'Sri Lanka',
    'Sri Lankan',
    true,
    'Contemporary Sri Lankan television featuring prime-time drama, music, and breaking news.',
    '#0ea5ff'
  ),
  (
    'TV Derana',
    '',
    'https://placeholder.invalid/tv-derana/live.m3u8',
    'Sri Lanka',
    'Sri Lankan',
    true,
    'Leading national broadcaster delivering live news bulletins, current affairs, and culture.',
    '#2563eb'
  ),
  (
    'Swarnavahini',
    '',
    'https://placeholder.invalid/swarnavahini/live.m3u8',
    'Sri Lanka',
    'Sri Lankan',
    true,
    'Family entertainment, live discussions, cinema, and daily Sri Lankan news coverage.',
    '#3b82f6'
  ),
  (
    'Rupavahini',
    '',
    'https://placeholder.invalid/rupavahini/live.m3u8',
    'Sri Lanka',
    'Sri Lankan',
    true,
    'National public television network covering education, heritage, sports, and official broadcasts.',
    '#0284c7'
  ),
  (
    'ITN',
    '',
    'https://placeholder.invalid/itn/live.m3u8',
    'Sri Lanka',
    'Sri Lankan',
    true,
    'Independent Television Network bringing live national news, drama, and public programming.',
    '#38bdf8'
  ),
  -- International Channels
  (
    'BBC News',
    '',
    'https://placeholder.invalid/bbc-news/live.m3u8',
    'United Kingdom',
    'International',
    true,
    '24-hour global newsroom covering world affairs, business, science, and live reports.',
    '#1d4ed8'
  ),
  (
    'CNN',
    '',
    'https://placeholder.invalid/cnn/live.m3u8',
    'United States',
    'International',
    true,
    'International breaking news, live correspondent coverage, and in-depth global analysis.',
    '#0369a1'
  ),
  (
    'Al Jazeera',
    '',
    'https://placeholder.invalid/al-jazeera/live.m3u8',
    'Qatar',
    'International',
    true,
    'Round-the-clock international journalism, documentaries, and global investigative reporting.',
    '#0284c7'
  ),
  (
    'DW',
    '',
    'https://placeholder.invalid/dw/live.m3u8',
    'Germany',
    'International',
    true,
    'Deutsche Welle English service featuring European perspectives, technology, and global news.',
    '#1d8eff'
  ),
  (
    'France 24',
    '',
    'https://placeholder.invalid/france-24/live.m3u8',
    'France',
    'International',
    true,
    'International news network delivering live coverage, debates, culture, and world economics.',
    '#0ea5e9'
  )
on conflict do nothing;
