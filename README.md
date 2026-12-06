# Comichwa

A modern Manga, Manhwa, and Manhua reader built with **Next.js 16**, **Tailwind CSS v4**, and **Supabase**.

## Features

- **Multi-Source Search & Browse (`/browse`)**: Searches across **MangaDex**, **AniList**, and **MangaUpdates** with filters for Content Rating (`Safe`, `Suggestive`, `Erotica`), Type (`Manga`, `Manhwa`, `Manhua`), Genres (`AND`/`OR`), Demographic, Status, Release Year, and Sort.
- **Title Details & Reader (`/title/[id]`, `/read/[chapter_id]`)**: Paginated & searchable chapter lists, server-side image proxy (`/api/image`) for MangaDex covers and pages, English/Original title toggle, and alternative reading links when chapters are hosted externally.
- **Optional Accounts & Personal Library (`/library`)**: No account is required to read. Users who sign in with email & password can save titles to **Watch Later**, organize by status (**Reading**, **Watch Later**, **Interested**, **On Break**, **Dropped**, **Completed**), and track chapters read.
- **Themes & Preferences**: Switch between 4 themes (*Comix Dark*, *OLED Black*, *Cyberpunk Dusk*, *Nord Arctic*) and toggle **Mature / Brutal Content (18+)** in Settings.
- **Bug Reports & Admin Dashboard (`/admin`)**: Users can submit bug reports with multiple issue categories via the header feedback modal. Admins can unlock `/admin` to view/delete users and manage/resolve bug reports.

## Tech Stack

- **Framework**: Next.js 16 (App Router) & React 19
- **Styling**: Tailwind CSS v4
- **Auth & Database**: Supabase (`@supabase/supabase-js`)
- **APIs**: MangaDex API, AniList GraphQL API, MangaUpdates API

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables** in `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ADMIN_SECRET=your_admin_passcode
   # Optional: allows /admin to list and delete all Supabase Auth users
   # SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
   ```

3. **Run the development server**:
   ```bash
   npm run dev
   ```
   *(On Windows PowerShell, if script execution is restricted, run `npm.cmd run dev`.)*

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Deploy on Vercel

1. Import this repository in [Vercel](https://vercel.com).
2. Add the environment variables from `.env.local` in **Environment Variables**.
3. Click **Deploy**.
4. Add your deployed Vercel URL to **Supabase Dashboard → Authentication → URL Configuration** (`Site URL` and `Redirect URLs`).
