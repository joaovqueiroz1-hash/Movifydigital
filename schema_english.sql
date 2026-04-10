-- ==========================================
-- MOVIFY DIGITAL - SCHEMA SUPABASE (ENGLISH)
-- ALIGNED WITH src/types/database.ts
-- ==========================================

-- 1. Criação dos TIPOS (Enums)
CREATE TYPE public.user_role AS ENUM ('admin', 'member', 'client');
CREATE TYPE public.client_status AS ENUM ('active', 'paused', 'cancelled');
CREATE TYPE public.task_status AS ENUM ('briefing', 'todo', 'in_progress', 'internal_review', 'awaiting_client', 'approved', 'scheduled', 'published');
CREATE TYPE public.task_priority AS ENUM ('urgent', 'high', 'medium', 'low');
CREATE TYPE public.task_type AS ENUM ('feed_post', 'story', 'reels', 'carousel', 'ad_creative', 'other');
CREATE TYPE public.approval_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE public.content_type AS ENUM ('image', 'video', 'carousel', 'document');
CREATE TYPE public.note_category AS ENUM ('preferences', 'client_feedback', 'decisions', 'references', 'general');
CREATE TYPE public.notification_type AS ENUM ('task_assigned', 'task_review', 'content_ready', 'approval_result', 'task_overdue', 'approval_timeout', 'contract_expiring', 'payment_pending', 'metrics_imported');
CREATE TYPE public.financial_type AS ENUM ('revenue', 'expense');

-- 2. Tabela Profiles
CREATE TABLE public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    role public.user_role DEFAULT 'client'::public.user_role NOT NULL,
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Tabela Clients
CREATE TABLE public.clients (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    cnpj TEXT UNIQUE,
    contact_name TEXT,
    contact_email TEXT,
    contact_phone TEXT,
    instagram TEXT,
    website TEXT,
    services TEXT[] DEFAULT '{}',
    contract_value DECIMAL(10,2),
    contract_start DATE,
    contract_end DATE,
    payment_method TEXT,
    tone_of_voice TEXT,
    target_audience TEXT,
    status public.client_status DEFAULT 'active'::public.client_status NOT NULL,
    logo_url TEXT,
    brand_colors TEXT[] DEFAULT '{}',
    assigned_member_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    client_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    posts_per_month INTEGER DEFAULT 0 NOT NULL,
    cancelled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Tabela Tasks
CREATE TABLE public.tasks (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    title TEXT NOT NULL,
    client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE NOT NULL,
    type public.task_type DEFAULT 'feed_post'::public.task_type NOT NULL,
    status public.task_status DEFAULT 'todo'::public.task_status NOT NULL,
    priority public.task_priority DEFAULT 'medium'::public.task_priority NOT NULL,
    assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    due_date DATE,
    publish_date DATE,
    briefing TEXT,
    caption TEXT,
    internal_notes TEXT,
    version INTEGER DEFAULT 1 NOT NULL,
    parent_task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
    position INTEGER DEFAULT 0 NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Tabela Assets
CREATE TABLE public.assets (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    task_id UUID REFERENCES public.tasks(id) ON DELETE CASCADE NOT NULL,
    client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE NOT NULL,
    url TEXT NOT NULL,
    thumbnail_url TEXT,
    file_name TEXT,
    file_size INTEGER,
    content_type public.content_type DEFAULT 'image'::public.content_type NOT NULL,
    mime_type TEXT,
    version INTEGER DEFAULT 1 NOT NULL,
    is_reference BOOLEAN DEFAULT false NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Tabela Approvals
CREATE TABLE public.approvals (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    task_id UUID REFERENCES public.tasks(id) ON DELETE CASCADE NOT NULL,
    client_user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    status public.approval_status DEFAULT 'pending'::public.approval_status NOT NULL,
    comment TEXT,
    version INTEGER DEFAULT 1 NOT NULL,
    swiped_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Tabela Notes (Client CRM)
CREATE TABLE public.notes (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE NOT NULL,
    author_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    content TEXT NOT NULL,
    category public.note_category DEFAULT 'general'::public.note_category NOT NULL,
    pinned BOOLEAN DEFAULT false NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Tabela Financial Entries
CREATE TABLE public.financial_entries (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
    type public.financial_type DEFAULT 'revenue'::public.financial_type NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    description TEXT,
    month TEXT NOT NULL, -- e.g. "2026-04"
    is_paid BOOLEAN DEFAULT false NOT NULL,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- ROW LEVEL SECURITY (RLS)
-- ==========================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_entries ENABLE ROW LEVEL SECURITY;

-- Admins tem acesso a tudo
CREATE POLICY "Admins full access profiles" ON public.profiles FOR ALL USING ( (SELECT role FROM profiles WHERE id = auth.uid()) = 'admin' );
CREATE POLICY "Admins full access clients" ON public.clients FOR ALL USING ( (SELECT role FROM profiles WHERE id = auth.uid()) = 'admin' );
CREATE POLICY "Admins full access tasks" ON public.tasks FOR ALL USING ( (SELECT role FROM profiles WHERE id = auth.uid()) = 'admin' );
CREATE POLICY "Admins full access assets" ON public.assets FOR ALL USING ( (SELECT role FROM profiles WHERE id = auth.uid()) = 'admin' );
CREATE POLICY "Admins full access approvals" ON public.approvals FOR ALL USING ( (SELECT role FROM profiles WHERE id = auth.uid()) = 'admin' );
CREATE POLICY "Admins full access notes" ON public.notes FOR ALL USING ( (SELECT role FROM profiles WHERE id = auth.uid()) = 'admin' );
CREATE POLICY "Admins full access finance" ON public.financial_entries FOR ALL USING ( (SELECT role FROM profiles WHERE id = auth.uid()) = 'admin' );

-- Configuração de Realtime nas tabelas cruciais
alter publication supabase_realtime add table public.tasks;
alter publication supabase_realtime add table public.approvals;
