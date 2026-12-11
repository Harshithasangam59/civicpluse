# CivicPulse AI

> **Turning citizen complaints into intelligent city action.**

Built for **MindSprint 2K26** with React, Vite, TypeScript, Tailwind CSS, React Router, `@supabase/supabase-js`, `react-leaflet` + OpenStreetMap, `recharts`, and `lucide-react`.

---

## Setup & Running Locally

1. **Install dependencies**

```bash
cd civicpulse-ai
npm install
```

2. **Configure Supabase credentials**

Fill in `civicpulse-ai/.env` (created from `.env.example`) with your Supabase project URL and anonymous public key:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

> Never commit `.env` or use a service role key in frontend code.

3. **Run the development server**

```bash
npm run dev
```

4. **Typecheck & production build**

```bash
npm run typecheck
npm run build
```

---

## Connected Supabase Backend

- **Tables**: `profiles(id, role)`, `complaints(...)`, `incidents(...)`, `agent_logs(...)`
- **Storage**: public bucket `complaint-photos`
- **Edge Function**: `swift-service` invoked via `supabase.functions.invoke('swift-service', { body: { complaint_id } })`

---

## Pages & Capabilities

- **`/` (Landing)**: Hero + AI mockup, live Supabase stats strip, 4-step workflow, 5-agent showcase, capabilities grid, live map preview, CTA banner, and MindSprint 2K26 footer.
- **`/login` & `/signup`**: Supabase Auth with role lookup from `profiles` (`admin` → `/admin`, `citizen` → `/report`).
- **`/report` (Citizens)**: Photo upload / mobile camera, multilingual voice-to-text & audio recorder (`VoiceRecorder`), browser geolocation + tap-to-pin Leaflet map, Storage upload, `complaints` insert, animated `swift-service` triage progress, duplicate/review/fallback states.
- **`/my-complaints` (Citizens)**: Logged-in user's complaints newest-first with 10-second auto-refresh and 4-stage progress timeline.
- **`/map` (Public)**: Full-screen `react-leaflet` OpenStreetMap view of `incidents` color-coded by severity with filter chips and popups.
- **`/admin` (Admins only)**: Full Admin Interaction Board with KPIs, synced filters, priority-sorted table + interactive map, optimistic status updates, Incident Detail & Agent Trace drawer with Copy Letter, Needs Review approval/rejection tab, Recharts analytics, 10s auto-refresh, and `"Load sample data"` button (40 Vijayawada incidents).
