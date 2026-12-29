# NEXA TV — Premium Live TV Streaming Platform

A modern, dark-themed live television streaming platform built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **HLS.js**, and **Supabase**.

---

## Features

### Customer Streaming Website
- **Premium Dark Glassmorphic UI**: Obsidian black, midnight navy, and electric blue palette with responsive desktop, tablet, and mobile layouts.
- **Navigation**: Working routes for **Home** (`/`), **Sri Lanka** (`/sri-lanka`), **International** (`/international`), and **Favorites** (`/favorites`).
- **Live HLS Video Player (`HLS.js` + Native HLS Fallback)**:
  - Supports `.m3u8` adaptive streaming manifests via `hls.js` and native HLS on Safari/iOS.
  - Custom controls: Play/Pause, Volume slider & Mute, Fullscreen, Stream Quality selector (when multi-bitrate manifests load), Loading indicator, Error recovery, and Retry button.
  - Keyboard shortcuts when player is focused: `Space`/`K` (Play/Pause), `M` (Mute), `F` (Fullscreen).
  - Friendly standby overlay when a channel awaits an authorized broadcast URL.
- **Live Discovery**: Real-time search bar, category pill filters, country dropdown, scrollable channel guide, electric blue `LIVE` indicator, and persistent Favorites saved in `localStorage`.
- **Official Starter Channel Lineup**:
  - **Sri Lankan**: Sirasa TV, Hiru TV, TV Derana, Swarnavahini, Rupavahini, ITN
  - **International**: BBC News, CNN, Al Jazeera, DW, France 24
  - All starter stream URLs intentionally use RFC 2606 `.invalid` placeholders until authorized `.m3u8` broadcast URLs are added.

### Secure Admin Console (`/admin`)
- Protected by real **Supabase Auth** and **Role-Based Access Control (RBAC)**.
- **Dashboard Overview**: Total channels, active channels, live feeds ready, and countries/categories count.
- **Channel Management**: Add, edit, delete, enable/disable channels, update `.m3u8` stream URLs, and upload channel logos to Supabase Storage (`channel-logos` bucket).
- **Categories & Countries**: Add, rename, and remove categories and countries dynamically.
- **Real-time Sync**: Changes made in `/admin` immediately propagate to the customer website via Supabase Realtime.

### Security Architecture
- **Row Level Security (RLS)** enabled on `channels`, `categories`, `countries`, `user_roles`, and `storage.objects`.
- Public users (`anon`) can **only read active channels** (`is_active = true`).
- Only authenticated users with `role = 'admin'` in `public.user_roles` (checked server-side via `public.is_admin()`) can create, edit, or delete channels, categories, countries, or logos.
- Input sanitization, strict `http(s)` URL protocol checks, and file MIME/size validation (PNG, JPG, WebP, SVG up to 2 MB).
- Client-side code uses **only** the public `VITE_SUPABASE_ANON_KEY`.

---

## Project Structure

```text
nexa-tv/
├── .env.example
├── index.html
├── public/
│   ├── favicon.svg
│   └── images/
│       └── standby-backdrop.jpg
├── supabase/
│   ├── migrations/
│   │   └── 001_initial_schema.sql   # Tables, RBAC, RLS, Realtime, Storage
│   └── seed.sql                     # Official 11 channels (placeholder URLs)
└── src/
    ├── components/
    │   ├── admin/                   # AdminRoute, ChannelFormModal, TaxonomyManager, ConfirmDialog
    │   ├── channels/                # ChannelCard, ChannelList, FilterBar
    │   ├── common/                  # NexaLogo, ChannelAvatar, LiveIndicator
    │   ├── layout/                  # Navbar
    │   └── player/                  # LivePlayer (HLS.js + native HLS)
    ├── context/                     # AuthContext, ChannelsContext, ToastContext
    ├── data/                        # defaultCatalog.ts
    ├── hooks/                       # useFavorites.ts
    ├── lib/                         # supabase.ts, streamUtils.ts, validation.ts
    ├── pages/                       # HomePage, AdminLoginPage, AdminDashboardPage
    ├── services/                    # channelService.ts
    ├── types/                       # index.ts
    ├── App.tsx
    ├── index.css
    └── main.tsx
```

---

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Fill in your Supabase project credentials (found in **Supabase Dashboard → Project Settings → API**):

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
```

> **Note**: Never expose your `service_role` key in `.env` or frontend code.

### 3. Set Up the Supabase Database & Storage

1. Open your Supabase Dashboard → **SQL Editor**.
2. Run the full contents of [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql).
   - Creates `user_roles`, `categories`, `countries`, and `channels` tables.
   - Enables Row Level Security (RLS) and `public.is_admin()` helper.
   - Enables Realtime subscriptions.
   - Creates the `channel-logos` public storage bucket with admin-only upload/delete policies.
3. Run [`supabase/seed.sql`](supabase/seed.sql) to insert the default categories, countries, and the 11 starter channels.

### 4. Create Your First Admin Account

1. Go to **Supabase Dashboard → Authentication → Users → Add User** and create a user with your email & strong password (enable **Auto Confirm User**).
2. If you already created the schema earlier, run [`supabase/migrations/002_fix_admin_rbac.sql`](supabase/migrations/002_fix_admin_rbac.sql) first (safe & idempotent; keeps RLS strictly enabled and reloads PostgREST schema cache).
3. In **SQL Editor**, run [`supabase/assign_admin.sql`](supabase/assign_admin.sql) after replacing `'your-admin-email@example.com'` with your real Supabase Auth user email:

```sql
insert into public.user_roles (user_id, role)
select id, 'admin' from auth.users where lower(email) = lower('your-admin-email@example.com')
on conflict (user_id) do update set role = excluded.role;
```

#### Troubleshooting: "Access denied. This account does not have administrator privileges."
- **Most common cause**: Your user exists in `auth.users`, but has **no row** (or `role = 'viewer'`) in `public.user_roles`. Run Step 2 and Step 3 in `supabase/assign_admin.sql` to verify and assign `role = 'admin'`.
- **Missing schema/RPC or stale cache**: Run `supabase/migrations/002_fix_admin_rbac.sql` to ensure `public.user_roles`, `public.is_admin()`, non-recursive RLS policies, grants, and `notify pgrst, 'reload schema'` are all in place.
- **Verify RLS stays enabled**: Step 4 of `supabase/assign_admin.sql` confirms `rowsecurity = true` on `user_roles`, `channels`, `categories`, and `countries`. Never disable RLS to fix login issues.

### 5. Run the Development Server

```bash
npm run dev
```

- Customer website: `http://localhost:5173/`
- Admin login: `http://localhost:5173/admin/login`
- Admin dashboard: `http://localhost:5173/admin`

### 6. Build for Production

```bash
npm run build
npm run preview
```

---

## Adding Authorized Live Streams

1. Sign in at `/admin/login` with your authorized admin account.
2. Click **Add Channel** or the **Edit** icon beside any existing channel.
3. Enter the **authorized `.m3u8` HLS stream URL** (must be `https://` or `http://` and allow CORS from your website's origin).
4. Optionally upload a channel logo (PNG, JPG, WebP, or SVG, max 2 MB).
5. Save — the channel immediately switches from `STANDBY` to `LIVE` on the customer website.

---

## Notes on Starter Catalog Mode

If `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are not yet set, the customer site displays the official 11-channel starter catalog in read-only mode so you can inspect the full UI immediately. Admin login remains strictly disabled until a real Supabase project is connected — no fake authentication is used.
