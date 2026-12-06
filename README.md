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
