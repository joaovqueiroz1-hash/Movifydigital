-- ==========================================
-- MOVIFY DIGITAL - SCHEMA SUPABASE
-- Plataforma de Gestão para Agências
-- Single-Agency / Real-time / RLS Seguro
-- ==========================================

-- 1. Criação dos TIPOS (Enums)
CREATE TYPE public.user_role AS ENUM ('admin', 'gerente', 'operacional', 'cliente');
CREATE TYPE public.task_status AS ENUM ('backlog', 'em_producao', 'revisao_interna', 'aprovacao_cliente', 'concluido');
CREATE TYPE public.fatura_status AS ENUM ('pendente', 'pago', 'vencido', 'cancelado');
CREATE TYPE public.moeda AS ENUM ('BRL', 'USD');

-- 2. Tabela de Perfil de Usuários (Extensão do auth.users)
CREATE TABLE public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    nome TEXT NOT NULL,
    celular_whatsapp TEXT,
    role public.user_role DEFAULT 'cliente'::public.user_role NOT NULL,
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Tabela de Clientes da Agência
CREATE TABLE public.clientes (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    nome_empresa TEXT NOT NULL,
    cnpj TEXT UNIQUE,
    logo_url TEXT,
    gerente_responsavel_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL, -- Account Manager
    status BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Associativa: Usuários Cliente -> Tabela Cliente
CREATE TABLE public.cliente_usuarios (
    usuario_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    cliente_id UUID REFERENCES public.clientes(id) ON DELETE CASCADE,
    PRIMARY KEY (usuario_id, cliente_id)
);

-- 4. Tabela de Projetos (Fees, Lançamentos, Campanhas)
CREATE TABLE public.projetos (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    cliente_id UUID REFERENCES public.clientes(id) ON DELETE CASCADE NOT NULL,
    nome TEXT NOT NULL,
    descricao TEXT,
    status BOOLEAN DEFAULT true,
    data_inicio DATE,
    data_fim DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Tabela de Tarefas (O "Engine" de Produção)
CREATE TABLE public.tarefas (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    projeto_id UUID REFERENCES public.projetos(id) ON DELETE CASCADE NOT NULL,
    responsavel_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL, -- Quem está executando (Design/Copy/Tráfego)
    titulo TEXT NOT NULL,
    descricao TEXT,
    status public.task_status DEFAULT 'backlog'::public.task_status NOT NULL,
    prazo TIMESTAMPTZ,
    tags TEXT[],
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Tabela de Arquivos / Entregáveis
CREATE TABLE public.arquivos (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    tarefa_id UUID REFERENCES public.tarefas(id) ON DELETE CASCADE,
    projeto_id UUID REFERENCES public.projetos(id) ON DELETE CASCADE,
    storage_path TEXT NOT NULL, -- Caminho no Supabase Storage
    tipo TEXT NOT NULL, -- image/png, video/mp4, etc.
    nome_original TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Tabela de Comentários (Hub de Aprovação / Feed Slack interno)
CREATE TABLE public.comentarios (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    tarefa_id UUID REFERENCES public.tarefas(id) ON DELETE CASCADE NOT NULL,
    autor_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    conteudo TEXT NOT NULL,
    is_internal BOOLEAN DEFAULT false, -- Se TRUE, cliente NÃO vê (Thread de Decisão Interna)
    
    -- HUB DE APROVAÇÃO SUPERIOR: Coordenadas de pinpoint na imagem ou vídeo
    arquivo_referencia_id UUID REFERENCES public.arquivos(id) ON DELETE CASCADE,
    coord_x FLOAT, -- % posição X na imagem
    coord_y FLOAT, -- % posição Y na imagem
    video_timestamp FLOAT, -- Segundo exato do vídeo em aprovação
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Tabela de Faturamento (Integração com Asaas/Gateway)
CREATE TABLE public.faturas (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    cliente_id UUID REFERENCES public.clientes(id) ON DELETE CASCADE NOT NULL,
    projeto_id UUID REFERENCES public.projetos(id) ON DELETE SET NULL,
    gateway_id TEXT, -- ID da cobrança no Asaas/MercadoPago
    valor DECIMAL(10,2) NOT NULL,
    moeda public.moeda DEFAULT 'BRL'::public.moeda NOT NULL,
    status public.fatura_status DEFAULT 'pendente'::public.fatura_status NOT NULL,
    descricao TEXT NOT NULL,
    url_pagamento TEXT, -- Link do boleto/checkout
    data_vencimento DATE NOT NULL,
    data_pagamento DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);


-- ==========================================
-- ROW LEVEL SECURITY (RLS)
-- O Segredo da Separação de Dados
-- ==========================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projetos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tarefas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.arquivos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comentarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faturas ENABLE ROW LEVEL SECURITY;

-- Exemplo RLS Tarefas:
-- 1. Admin/Gerente: Vê e edita tudo.
-- 2. Operacional: Vê / edita tarefas onde é responsavel ou estão em projetos abertos da agência.
-- 3. Cliente: SÓ VÊ TAREFAS se o 'status' for 'aprovacao_cliente' ou 'concluido' E pertencer ao seu 'cliente_id'.

CREATE POLICY "Admin tem acesso total" ON public.tarefas FOR ALL 
USING ( (SELECT role FROM profiles WHERE id = auth.uid()) = 'admin' );

CREATE POLICY "Clientes veem apenas estado de aprovação de seu escopo" ON public.tarefas FOR SELECT
USING (
    status IN ('aprovacao_cliente', 'concluido') 
    AND projeto_id IN (
        SELECT id FROM projetos WHERE cliente_id IN (
            SELECT cliente_id FROM cliente_usuarios WHERE usuario_id = auth.uid()
        )
    )
);

CREATE POLICY "Clientes não veem comentários internos" ON public.comentarios FOR SELECT
USING (
    is_internal = false
    AND tarefa_id IN (
        SELECT t.id FROM tarefas t
        JOIN projetos p ON t.projeto_id = p.id
        JOIN cliente_usuarios cu ON p.cliente_id = cu.cliente_id
        WHERE cu.usuario_id = auth.uid()
        AND t.status IN ('aprovacao_cliente', 'concluido')
    )
);

CREATE POLICY "Admin e Operacional veem todos os comentários" ON public.comentarios FOR ALL
USING (
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('admin', 'gerente', 'operacional')
);

-- ==========================================
-- TRIGGERS PARA UPDATED_AT E REAL-TIME
-- ==========================================
-- Configuração de Realtime nas tabelas cruciais
alter publication supabase_realtime add table public.tarefas;
alter publication supabase_realtime add table public.comentarios;
alter publication supabase_realtime add table public.faturas;
