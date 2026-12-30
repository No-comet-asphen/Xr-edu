-- Anatome 3D Interactive Anatomy & Pathology Learning Platform
-- Supabase Schema Migration (per solution.md)

create extension if not exists vector;

-- 1. Cases (Brain, Heart, Knee)
create table if not exists cases (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,               -- 'brain' | 'heart' | 'knee'
  code text not null,                      -- 'CASE-NEURO-01'
  category text not null,                  -- 'NEUROLOGY' | 'CARDIOLOGY' | 'ORTHOPEDICS'
  difficulty text not null default 'Intermediate',
  estimated_minutes int not null default 30,
  title text not null,
  disease_name text not null,
  disease_summary text not null,
  glb_url text not null,
  secondary_glb_url text,
  mri_slice_urls jsonb not null,           -- ordered array of WebP/JPG/PNG URLs
  scan_modality text not null,
  scan_orientation text not null,
  total_slices int not null default 36,
  created_at timestamptz default now()
);

-- 2. Clickable 3D Anatomy Parts
create table if not exists anatomy_parts (
  id uuid primary key default gen_random_uuid(),
  case_id uuid references cases(id) on delete cascade,
  mesh_name text not null,                 -- exact mesh / region identifier
  display_name text not null,
  is_pathology boolean default false,
  description text not null,
  location text not null,
  clinical_function text not null,
  related_pathology text not null,
  linked_mri_slice int not null,           -- 1-based slice display index
  pin_position jsonb not null,             -- normalized { "x": 0, "y": 0, "z": 0 }
  camera_position jsonb not null,          -- { "x": 0, "y": 1.2, "z": 3.5 }
  unique (case_id, mesh_name)
);

-- 3. Step-by-Step Procedure Guide
create table if not exists procedure_steps (
  id uuid primary key default gen_random_uuid(),
  case_id uuid references cases(id) on delete cascade,
  step_order int not null,
  title text not null,
  summary text not null,
  focus_mesh_name text,
  focus_label text not null,
  safety_note text not null,
  trajectory text not null,
  linked_mri_slice int,
  camera_position jsonb not null,
  unique (case_id, step_order)
);

-- 4. RAG Knowledge Base for AI Anatomy Tutor
create table if not exists knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  case_id uuid references cases(id) on delete cascade,
  content text not null,
  embedding vector(1536)
);

-- 5. Optional Chat Logs
create table if not exists chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  case_id uuid references cases(id) on delete cascade,
  role text check (role in ('user', 'assistant')),
  content text not null,
  ui_action jsonb,
  created_at timestamptz default now()
);

-- Enable Row Level Security with read-only public access on catalog tables
alter table cases enable row level security;
alter table anatomy_parts enable row level security;
alter table procedure_steps enable row level security;
alter table knowledge_chunks enable row level security;

create policy "Allow public read on cases"
  on cases for select using (true);

create policy "Allow public read on anatomy_parts"
  on anatomy_parts for select using (true);

create policy "Allow public read on procedure_steps"
  on procedure_steps for select using (true);

-- Vector similarity search RPC for the Edge Function
create or replace function match_knowledge_chunks(
  query_embedding vector(1536),
  target_case_id uuid,
  match_count int default 5
)
returns table (
  id uuid,
  case_id uuid,
  content text,
  similarity float
)
language sql stable
as $$
  select
    kc.id,
    kc.case_id,
    kc.content,
    1 - (kc.embedding <=> query_embedding) as similarity
  from knowledge_chunks kc
  where target_case_id is null or kc.case_id = target_case_id
  order by kc.embedding <=> query_embedding
  limit match_count;
$$;
