# Anatome — 3D Interactive Anatomy & Pathology Learning Platform

Interactive web-based 3D anatomy prototype for medical students built with **Next.js 15 (App Router)**, **React 19**, **React Three Fiber**, **Zustand**, and **Tailwind CSS**, matching the **Anatome Academic Atlas** Stitch design system and the architecture defined in `../solution.md`.

> **Disclaimer:** Strictly for educational and prototyping purposes. Not intended for clinical diagnosis, treatment planning, or patient care.

## Pages Included

- `/` — Landing Page
- `/workspace` — Full-bleed 3-panel Interactive 3D Anatomy & Pathology Workspace (`?case=brain|heart|knee`)
- `/cases` — Anatomy Case Library with organ filtering and search
- `/procedures` — Guided Surgical Procedure Learning with live synced 3D view
- `/tutor` — AI Anatomy Tutor with live 3D context, MRI strip, and `uiAction` scene control
- `/dashboard` — Student Dashboard
- `/progress` — Student Learning Progress analytics

## 3D Models & Imaging Paired

All 8 `.glb` assets from `../model/` are served locally under `public/models/` and switchable directly inside the 3D Workspace via **3D Mesh Variant**:

- **Brain:** `brain_left.glb` + `brain_right.glb` (aligned split hemispheres) and `brain_mri.glb`
  - Paired MRIs: provided `Te-gl_187.jpg` (axial T1+C) and `Te-gl_85.jpg` (coronal T1+C) + axial reference
- **Heart:** `heart_covering.glb` + `heart_left.glb` (aligned dual-layer chambers) and `heart_nih3d.glb`
  - Paired Scan: labeled axial Cardiac CT Angiogram (`ct_heart_axial.jpg` from the Anatome Stitch project)
- **Knee:** `knee_clean.glb` and `knee_patella_fx.glb`
  - Paired MRIs: provided sagittal knee MRI (`mri.PNG`, cropped cleanly) + sagittal reference

## AI Tutor API (Groq · `openai/gpt-oss-120b`)

The AI Anatomy Tutor uses `POST /api/chat` with Groq's OpenAI-compatible endpoint (`https://api.groq.com/openai/v1/chat/completions`) and tool calling (`highlight_mesh`, `jump_to_mri_slice`, `go_to_procedure_step`, `toggle_xray`, `switch_case`):

1. Copy `.env.example` to `.env.local`
2. Set `GROQ_API_KEY=<your-groq-key>` (get one from https://console.groq.com/keys)
3. `GROQ_MODEL` defaults to `openai/gpt-oss-120b`
4. Restart the dev/production server — the AI Tutor badge flips from `LOCAL` to `GROQ LIVE`.

Without a key configured, it automatically falls back to the built-in local tutor so every 3D interaction still works.

## Optional Supabase Backend

The app works fully offline out of the box with local case data and a context-aware tutor fallback. To connect a live Supabase backend with `pgvector` RAG and tool-calling Edge Functions:

1. Apply `supabase/migrations/001_init_schema.sql`
2. Run `supabase/seed.sql`
3. Deploy `supabase/functions/anatomy-chat/index.ts` and configure `GROQ_API_KEY` (preferred for `openai/gpt-oss-120b`) or `OPENAI_API_KEY`
4. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to `.env.local`

## Deploy to Vercel (Free Hobby Tier)

Total `public/` asset size is **~10.2 MB** (all 8 optimized `.glb` models total 4.23 MB), with immutable edge caching in `vercel.json` and `unoptimized` images to preserve free-tier bandwidth and quotas.

1. Push `anatome-app` to a GitHub repository (`.gitignore` already excludes `.env.local` and `node_modules/`).
2. Import the repo in Vercel (Hobby Free Tier). If you push the parent folder instead, set **Root Directory** to `anatome-app`.
3. Under **Project Settings → Environment Variables**, add:
   - `GROQ_API_KEY` = your key from https://console.groq.com/keys
   - `GROQ_MODEL` = `openai/gpt-oss-120b`
4. Click **Deploy**. `/api/chat` runs as a Node.js serverless function (`maxDuration: 30s`) with automatic timeout fallback to the local tutor.

## Run Locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.
