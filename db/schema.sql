-- ============================================
-- CAREERLAUNCH SUPABASE DATABASE SCHEMA
-- ============================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_cron";

-- ============================================
-- USERS & AUTHENTICATION
-- ============================================

-- Users table (extends Supabase auth.users)
CREATE TABLE public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL UNIQUE,
    full_name VARCHAR(255),
    phone VARCHAR(20),
    whatsapp_number VARCHAR(20),
    linkedin_url TEXT,
    
    -- Profile information
    bio TEXT,
    location VARCHAR(100),
    current_title VARCHAR(255),
    years_of_experience INTEGER,
    
    -- Preferences
    desired_roles TEXT[], -- Array of job titles
    preferred_locations TEXT[],
    preferred_work_types TEXT[], -- ['remote', 'hybrid', 'onsite']
    min_salary INTEGER,
    max_salary INTEGER,
    currency VARCHAR(3) DEFAULT 'KES',
    
    -- Settings
    daily_application_limit INTEGER DEFAULT 30,
    auto_apply_enabled BOOLEAN DEFAULT true,
    application_review_level VARCHAR(20) DEFAULT 'sample', -- 'none', 'sample', 'all'
    ai_customization_level INTEGER DEFAULT 7, -- 1-10 scale
    
    -- Subscription
    subscription_tier VARCHAR(20) DEFAULT 'free', -- 'free', 'starter', 'professional', 'premium'
    subscription_status VARCHAR(20) DEFAULT 'active',
    subscription_started_at TIMESTAMP WITH TIME ZONE,
    subscription_expires_at TIMESTAMP WITH TIME ZONE,
    
    -- Notification preferences
    email_notifications JSONB DEFAULT '{"applied": true, "response": true, "interview": true, "daily_summary": true, "weekly_report": true}'::jsonb,
    whatsapp_notifications JSONB DEFAULT '{"applied": false, "response": true, "interview": true, "daily_summary": false, "weekly_report": false}'::jsonb,
    sms_notifications JSONB DEFAULT '{"applied": false, "response": true, "interview": true, "daily_summary": false, "weekly_report": false}'::jsonb,
    
    -- Metadata
    onboarding_completed BOOLEAN DEFAULT false,
    last_active_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- CVS & DOCUMENTS
-- ============================================

-- Original CVs table
CREATE TABLE public.original_cvs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    
    -- CV Content (structured)
    full_name VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(20),
    location VARCHAR(255),
    linkedin_url TEXT,
    portfolio_url TEXT,
    
    -- Professional Summary
    professional_summary TEXT,
    
    -- Experience (JSONB for flexibility)
    work_experience JSONB, -- [{ company, title, start_date, end_date, description, achievements[] }]
    
    -- Education
    education JSONB, -- [{ institution, degree, field, start_date, end_date, gpa, honors[] }]
    
    -- Skills
    technical_skills TEXT[],
    soft_skills TEXT[],
    languages JSONB, -- [{ language, proficiency }]
    certifications JSONB, -- [{ name, issuer, date, credential_url }]
    
    -- Projects
    projects JSONB, -- [{ name, description, technologies[], url, start_date, end_date }]
    
    -- Additional sections
    volunteer_experience JSONB,
    publications JSONB,
    awards JSONB,
    
    -- File storage
    pdf_url TEXT,
    docx_url TEXT,
    raw_text TEXT, -- Original CV text for reference
    
    -- Metadata
    is_primary BOOLEAN DEFAULT true,
    version INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for fast user lookups
CREATE INDEX idx_original_cvs_user_id ON public.original_cvs(user_id);

-- ============================================
-- JOBS
-- ============================================

-- Jobs table (scraped and analyzed jobs)
CREATE TABLE public.jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Source information
    url TEXT NOT NULL UNIQUE,
    platform VARCHAR(100), -- 'linkedin', 'indeed', 'glassdoor', etc.
    external_id VARCHAR(255), -- Platform's job ID
    
    -- Basic information
    title VARCHAR(500) NOT NULL,
    company_name VARCHAR(255) NOT NULL,
    company_url TEXT,
    company_logo_url TEXT,
    
    -- Location
    location VARCHAR(255),
    is_remote BOOLEAN DEFAULT false,
    is_hybrid BOOLEAN DEFAULT false,
    
    -- Job details
    description TEXT,
    requirements TEXT,
    responsibilities TEXT,
    
    -- Structured data (AI extracted)
    job_type VARCHAR(50), -- 'full-time', 'part-time', 'contract', 'internship'
    experience_level VARCHAR(50), -- 'entry', 'mid', 'senior', 'lead'
    category VARCHAR(100), -- 'engineering', 'design', 'marketing', etc.
    
    -- Skills & requirements
    required_skills TEXT[],
    preferred_skills TEXT[],
    required_experience_years INTEGER,
    
    -- Compensation
    salary_min INTEGER,
    salary_max INTEGER,
    salary_currency VARCHAR(3),
    salary_period VARCHAR(20), -- 'hourly', 'monthly', 'yearly'
    
    -- Benefits
    benefits TEXT[],
    
    -- Application details
    application_deadline TIMESTAMP WITH TIME ZONE,
    application_email VARCHAR(255),
    application_url TEXT,
    requires_cover_letter BOOLEAN DEFAULT false,
    
    -- AI Analysis
    job_embedding VECTOR(1536), -- For semantic search
    keywords TEXT[],
    
    -- Metadata
    posted_date TIMESTAMP WITH TIME ZONE,
    scraped_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_active BOOLEAN DEFAULT true,
    views_count INTEGER DEFAULT 0,
    applications_count INTEGER DEFAULT 0,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_jobs_platform ON public.jobs(platform);
CREATE INDEX idx_jobs_company ON public.jobs(company_name);
CREATE INDEX idx_jobs_active ON public.jobs(is_active);
CREATE INDEX idx_jobs_posted_date ON public.jobs(posted_date DESC);
CREATE INDEX idx_jobs_category ON public.jobs(category);

-- ============================================
-- APPLICATIONS
-- ============================================

-- Applications table
CREATE TABLE public.applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
    
    -- Application status
    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'submitted', 'viewed', 'interview', 'rejected', 'accepted', 'withdrawn'
    application_method VARCHAR(50), -- 'platform', 'email', 'direct'
    
    -- Documents used
    customized_cv_id UUID REFERENCES public.customized_cvs(id),
    cover_letter_id UUID REFERENCES public.cover_letters(id),
    
    -- Application details
    application_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    submitted_at TIMESTAMP WITH TIME ZONE,
    viewed_at TIMESTAMP WITH TIME ZONE,
    response_received_at TIMESTAMP WITH TIME ZONE,
    
    -- Match analysis
    match_score DECIMAL(5,2), -- 0-100
    match_reasons TEXT[],
    customization_notes TEXT,
    
    -- Communication
    messages JSONB, -- [{ date, from, to, subject, body, type }]
    notes TEXT, -- User notes
    
    -- Interview details
    interview_scheduled_at TIMESTAMP WITH TIME ZONE,
    interview_type VARCHAR(50), -- 'phone', 'video', 'in-person'
    interview_location TEXT,
    interview_notes TEXT,
    
    -- Rejection details
    rejection_reason TEXT,
    rejection_feedback TEXT,
    
    -- Follow-up
    last_followup_at TIMESTAMP WITH TIME ZONE,
    next_followup_at TIMESTAMP WITH TIME ZONE,
    followup_count INTEGER DEFAULT 0,
    
    -- Metadata
    is_archived BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure one application per job per user
    UNIQUE(user_id, job_id)
);

-- Indexes
CREATE INDEX idx_applications_user_id ON public.applications(user_id);
CREATE INDEX idx_applications_job_id ON public.applications(job_id);
CREATE INDEX idx_applications_status ON public.applications(status);
CREATE INDEX idx_applications_date ON public.applications(application_date DESC);

-- ============================================
-- CUSTOMIZED CVs
-- ============================================

-- Customized CVs table (generated for specific jobs)
CREATE TABLE public.customized_cvs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    original_cv_id UUID NOT NULL REFERENCES public.original_cvs(id) ON DELETE CASCADE,
    job_id UUID REFERENCES public.jobs(id) ON DELETE SET NULL,
    
    -- Customized content (similar structure to original_cv but tailored)
    content JSONB, -- Full customized CV structure
    
    -- Customization details
    customizations_made TEXT[], -- List of what was changed
    skills_highlighted TEXT[], -- Skills emphasized for this job
    experience_reordered BOOLEAN DEFAULT false,
    
    -- AI generation details
    ai_model_used VARCHAR(50),
    generation_prompt TEXT,
    generation_tokens_used INTEGER,
    
    -- Files
    pdf_url TEXT,
    docx_url TEXT,
    html_content TEXT,
    
    -- Quality metrics
    ats_score DECIMAL(5,2), -- ATS compatibility score
    keyword_density JSONB, -- { keyword: count }
    readability_score DECIMAL(5,2),
    
    -- Metadata
    version INTEGER DEFAULT 1,
    is_approved BOOLEAN DEFAULT false, -- User reviewed and approved
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_customized_cvs_user_id ON public.customized_cvs(user_id);
CREATE INDEX idx_customized_cvs_job_id ON public.customized_cvs(job_id);

-- ============================================
-- COVER LETTERS
-- ============================================

-- Cover letters table
CREATE TABLE public.cover_letters (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    job_id UUID REFERENCES public.jobs(id) ON DELETE SET NULL,
    
    -- Content
    content TEXT NOT NULL,
    html_content TEXT,
    
    -- Structure
    opening_paragraph TEXT,
    body_paragraphs TEXT[],
    closing_paragraph TEXT,
    
    -- Customization
    company_research_used JSONB, -- Research data used to personalize
    key_achievements_highlighted TEXT[],
    
    -- AI generation
    ai_model_used VARCHAR(50),
    generation_prompt TEXT,
    generation_tokens_used INTEGER,
    
    -- Quality
    tone VARCHAR(50), -- 'professional', 'enthusiastic', 'formal'
    word_count INTEGER,
    
    -- Files
    pdf_url TEXT,
    docx_url TEXT,
    
    -- Metadata
    is_approved BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_cover_letters_user_id ON public.cover_letters(user_id);
CREATE INDEX idx_cover_letters_job_id ON public.cover_letters(job_id);

-- ============================================
-- COMPANY RESEARCH
-- ============================================

-- Company research table (cached research data)
CREATE TABLE public.companies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Basic info
    name VARCHAR(255) NOT NULL UNIQUE,
    website TEXT,
    logo_url TEXT,
    
    -- Details
    description TEXT,
    industry VARCHAR(100),
    size VARCHAR(50), -- '1-10', '11-50', '51-200', etc.
    founded_year INTEGER,
    headquarters VARCHAR(255),
    
    -- Culture & values
    mission TEXT,
    vision TEXT,
    values TEXT[],
    culture_description TEXT,
    
    -- Tech stack
    technologies_used TEXT[],
    
    -- News & updates
    recent_news JSONB, -- [{ title, url, date, summary }]
    
    -- Social
    linkedin_url TEXT,
    twitter_url TEXT,
    
    -- Research metadata
    last_researched_at TIMESTAMP WITH TIME ZONE,
    research_sources TEXT[],
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index
CREATE INDEX idx_companies_name ON public.companies(name);

-- ============================================
-- JOB SEARCH SESSIONS
-- ============================================

-- Job search sessions (user's active job searches)
CREATE TABLE public.job_search_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    
    -- Search parameters
    search_query TEXT,
    filters JSONB, -- { job_types[], locations[], salary_range{}, etc. }
    
    -- Status
    status VARCHAR(50) DEFAULT 'active', -- 'active', 'paused', 'completed'
    
    -- Statistics
    jobs_found INTEGER DEFAULT 0,
    jobs_applied INTEGER DEFAULT 0,
    jobs_matched INTEGER DEFAULT 0,
    
    -- Schedule
    application_schedule VARCHAR(50), -- 'immediate', 'daily', 'weekly'
    next_run_at TIMESTAMP WITH TIME ZONE,
    
    -- Metadata
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    paused_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index
CREATE INDEX idx_job_search_sessions_user_id ON public.job_search_sessions(user_id);
CREATE INDEX idx_job_search_sessions_status ON public.job_search_sessions(status);

-- ============================================
-- NOTIFICATIONS
-- ============================================

-- Notifications table
CREATE TABLE public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    
    -- Notification details
    type VARCHAR(50) NOT NULL, -- 'application_submitted', 'response_received', 'interview_invite', etc.
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    
    -- Related entities
    application_id UUID REFERENCES public.applications(id) ON DELETE SET NULL,
    job_id UUID REFERENCES public.jobs(id) ON DELETE SET NULL,
    
    -- Delivery
    channels TEXT[], -- ['email', 'whatsapp', 'sms', 'in_app']
    sent_at TIMESTAMP WITH TIME ZONE,
    delivered_at TIMESTAMP WITH TIME ZONE,
    
    -- Status
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMP WITH TIME ZONE,
    
    -- Action
    action_url TEXT,
    action_label VARCHAR(100),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX idx_notifications_type ON public.notifications(type);
CREATE INDEX idx_notifications_read ON public.notifications(is_read);

-- ============================================
-- ANALYTICS & METRICS
-- ============================================

-- User analytics table
CREATE TABLE public.user_analytics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    
    -- Date
    date DATE NOT NULL,
    
    -- Application metrics
    applications_sent INTEGER DEFAULT 0,
    applications_viewed INTEGER DEFAULT 0,
    responses_received INTEGER DEFAULT 0,
    interview_invites INTEGER DEFAULT 0,
    rejections INTEGER DEFAULT 0,
    
    -- Job search metrics
    jobs_searched INTEGER DEFAULT 0,
    jobs_matched INTEGER DEFAULT 0,
    
    -- Engagement metrics
    login_count INTEGER DEFAULT 0,
    session_duration INTEGER DEFAULT 0, -- in seconds
    
    -- Success metrics
    response_rate DECIMAL(5,2),
    interview_rate DECIMAL(5,2),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(user_id, date)
);

-- Index
CREATE INDEX idx_user_analytics_user_date ON public.user_analytics(user_id, date DESC);

-- ============================================
-- PAYMENTS & BILLING
-- ============================================

-- Payments table
CREATE TABLE public.payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    
    -- Payment details
    amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'KES',
    
    -- Payment method
    payment_method VARCHAR(50), -- 'mpesa', 'card', 'bank_transfer'
    payment_provider VARCHAR(50), -- 'stripe', 'flutterwave', 'mpesa'
    
    -- Transaction
    transaction_id VARCHAR(255),
    transaction_reference VARCHAR(255),
    
    -- Status
    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'completed', 'failed', 'refunded'
    
    -- Subscription details
    subscription_tier VARCHAR(20),
    subscription_period VARCHAR(20), -- 'monthly', 'yearly'
    subscription_starts_at TIMESTAMP WITH TIME ZONE,
    subscription_ends_at TIMESTAMP WITH TIME ZONE,
    
    -- Metadata
    metadata JSONB,
    
    -- Timestamps
    paid_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index
CREATE INDEX idx_payments_user_id ON public.payments(user_id);
CREATE INDEX idx_payments_status ON public.payments(status);

-- ============================================
-- ERROR LOGS
-- ============================================

-- Error logs table
CREATE TABLE public.error_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Error details
    error_type VARCHAR(100),
    error_message TEXT,
    stack_trace TEXT,
    
    -- Context
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    job_id UUID REFERENCES public.jobs(id) ON DELETE SET NULL,
    application_id UUID REFERENCES public.applications(id) ON DELETE SET NULL,
    
    -- Source
    source_node VARCHAR(100), -- n8n node that generated error
    workflow_id VARCHAR(100),
    execution_id VARCHAR(100),
    
    -- Additional data
    metadata JSONB,
    
    -- Status
    is_resolved BOOLEAN DEFAULT false,
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolution_notes TEXT,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index
CREATE INDEX idx_error_logs_created_at ON public.error_logs(created_at DESC);
CREATE INDEX idx_error_logs_user_id ON public.error_logs(user_id);

-- ============================================
-- PROCESSING QUEUE
-- ============================================

-- Processing queue table
CREATE TABLE public.processing_queue (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Task details
    task_type VARCHAR(50) NOT NULL, -- 'apply_job', 'generate_cv', 'scrape_jobs', etc.
    payload JSONB NOT NULL,
    
    -- Priority
    priority INTEGER DEFAULT 5, -- 1-10, higher = more urgent
    
    -- Status
    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'processing', 'completed', 'failed'
    
    -- Attempts
    attempts INTEGER DEFAULT 0,
    max_attempts INTEGER DEFAULT 3,
    last_error TEXT,
    
    -- Scheduling
    scheduled_for TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    next_retry_at TIMESTAMP WITH TIME ZONE,
    
    -- Result
    result JSONB,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_processing_queue_status ON public.processing_queue(status);
CREATE INDEX idx_processing_queue_scheduled ON public.processing_queue(scheduled_for);
CREATE INDEX idx_processing_queue_priority ON public.processing_queue(priority DESC);

-- ============================================
-- TEMPLATES
-- ============================================

-- CV templates table
CREATE TABLE public.cv_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Template details
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100), -- 'professional', 'creative', 'minimal', 'technical'
    
    -- Template structure
    html_template TEXT NOT NULL,
    css_styles TEXT,
    
    -- Customization options
    customizable_sections TEXT[],
    color_schemes JSONB,
    
    -- Metadata
    is_premium BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    usage_count INTEGER DEFAULT 0,
    
    preview_image_url TEXT,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.original_cvs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customized_cvs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cover_letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_search_sessions ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "Users can view own profile"
    ON public.users FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
    ON public.users FOR UPDATE
    USING (auth.uid() = id);

-- CVs policies
CREATE POLICY "Users can view own CVs"
    ON public.original_cvs FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own CVs"
    ON public.original_cvs FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own CVs"
    ON public.original_cvs FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own CVs"
    ON public.original_cvs FOR DELETE
    USING (auth.uid() = user_id);

-- Customized CVs policies
CREATE POLICY "Users can view own customized CVs"
    ON public.customized_cvs FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own customized CVs"
    ON public.customized_cvs FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Cover letters policies
CREATE POLICY "Users can view own cover letters"
    ON public.cover_letters FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own cover letters"
    ON public.cover_letters FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Applications policies
CREATE POLICY "Users can view own applications"
    ON public.applications FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own applications"
    ON public.applications FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own applications"
    ON public.applications FOR UPDATE
    USING (auth.uid() = user_id);

-- Notifications policies
CREATE POLICY "Users can view own notifications"
    ON public.notifications FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications"
    ON public.notifications FOR UPDATE
    USING (auth.uid() = user_id);

-- Jobs are public (everyone can view)
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Jobs are viewable by everyone"
    ON public.jobs FOR SELECT
    TO authenticated
    USING (true);

-- Companies are public
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Companies are viewable by everyone"
    ON public.companies FOR SELECT
    TO authenticated
    USING (true);

-- ============================================
-- FUNCTIONS & TRIGGERS
-- ============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to all relevant tables
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_original_cvs_updated_at BEFORE UPDATE ON public.original_cvs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_customized_cvs_updated_at BEFORE UPDATE ON public.customized_cvs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_cover_letters_updated_at BEFORE UPDATE ON public.cover_letters
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_applications_updated_at BEFORE UPDATE ON public.applications
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_jobs_updated_at BEFORE UPDATE ON public.jobs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_companies_updated_at BEFORE UPDATE ON public.companies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to calculate match score
CREATE OR REPLACE FUNCTION calculate_match_score(
    user_skills TEXT[],
    job_required_skills TEXT[],
    job_preferred_skills TEXT[],
    user_experience INTEGER,
    job_required_experience INTEGER
)
RETURNS DECIMAL AS $$
DECLARE
    skills_match DECIMAL;
    experience_match DECIMAL;
    total_score DECIMAL;
BEGIN
    -- Calculate skills match (70% weight)
    skills_match := (
        SELECT COUNT(*) * 1.0 / NULLIF(array_length(job_required_skills, 1), 0)
        FROM unnest(user_skills) AS skill
        WHERE skill = ANY(job_required_skills)
    ) * 70;
    
    -- Calculate experience match (30% weight)
    IF user_experience >= job_required_experience THEN
        experience_match := 30;
    ELSE
        experience_match := (user_experience * 1.0 / NULLIF(job_required_experience, 0)) * 30;
    END IF;
    
    total_score := COALESCE(skills_match, 0) + COALESCE(experience_match, 0);
    
    RETURN LEAST(total_score, 100);
END;
$$ LANGUAGE plpgsql;

-- Function to update user's last active timestamp
CREATE OR REPLACE FUNCTION update_user_last_active()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.users
    SET last_active_at = NOW()
    WHERE id = NEW.user_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update last_active on application creation
CREATE TRIGGER update_last_active_on_application
    AFTER INSERT ON public.applications
    FOR EACH ROW
    EXECUTE FUNCTION update_user_last_active();

-- ============================================
-- VIEWS
-- ============================================

-- View for user dashboard stats
CREATE OR REPLACE VIEW user_dashboard_stats AS
SELECT 
    u.id AS user_id,
    COUNT(DISTINCT a.id) AS total_applications,
    COUNT(DISTINCT CASE WHEN a.status = 'interview' THEN a.id END) AS interview_invites,
    COUNT(DISTINCT CASE WHEN a.status = 'viewed' THEN a.id END) AS applications_viewed,
    COUNT(DISTINCT CASE WHEN a.status = 'rejected' THEN a.id END) AS rejections,
    ROUND(
        COUNT(CASE WHEN a.status IN ('viewed', 'interview', 'accepted') THEN 1 END)::DECIMAL / 
        NULLIF(COUNT(a.id), 0) * 100, 
        2
    ) AS response_rate,
    ROUND(
        COUNT(CASE WHEN a.status = 'interview' THEN 1 END)::DECIMAL / 
        NULLIF(COUNT(a.id), 0) * 100, 
        2
    ) AS interview_rate,
    MAX(a.application_date) AS last_application_date,
    u.subscription_tier,
    u.daily_application_limit,
    u.auto_apply_enabled
FROM public.users u
LEFT JOIN public.applications a ON u.id = a.user_id
GROUP BY u.id;

-- View for application history with job details
CREATE OR REPLACE VIEW application_details AS
SELECT 
    a.id AS application_id,
    a.user_id,
    a.status,
    a.match_score,
    a.application_date,
    a.submitted_at,
    a.viewed_at,
    a.response_received_at,
    j.id AS job_id,
    j.title AS job_title,
    j.company_name,
    j.location,
    j.is_remote,
    j.platform,
    j.salary_min,
    j.salary_max,
    j.salary_currency,
    cv.pdf_url AS cv_url,
    cl.pdf_url AS cover_letter_url
FROM public.applications a
JOIN public.jobs j ON a.job_id = j.id
LEFT JOIN public.customized_cvs cv ON a.customized_cv_id = cv.id
LEFT JOIN public.cover_letters cl ON a.cover_letter_id = cl.id;

-- ============================================
-- SEED DATA (Optional)
-- ============================================

-- Insert default CV templates
INSERT INTO public.cv_templates (name, description, category, html_template, css_styles, is_premium) VALUES
('Professional', 'Clean and professional template suitable for corporate roles', 'professional', '<template_html>', '<template_css>', false),
('Creative', 'Modern and creative template for design roles', 'creative', '<template_html>', '<template_css>', false),
('Minimal', 'Minimalist template focused on content', 'minimal', '<template_html>', '<template_css>', false),
('Technical', 'Technical template optimized for engineering roles', 'technical', '<template_html>', '<template_css>', true);

-- ============================================
-- CLEANUP JOBS (Using pg_cron)
-- ============================================

-- Delete old error logs (older than 90 days)
SELECT cron.schedule(
    'delete-old-error-logs',
    '0 2 * * *', -- Run at 2 AM daily
    $$DELETE FROM public.error_logs WHERE created_at < NOW() - INTERVAL '90 days'$$
);

-- Delete old notifications (older than 30 days and read)
SELECT cron.schedule(
    'delete-old-notifications',
    '0 3 * * *', -- Run at 3 AM daily
    $$DELETE FROM public.notifications WHERE created_at < NOW() - INTERVAL '30 days' AND is_read = true$$
);

-- Archive old applications (older than 1 year and not successful)
SELECT cron.schedule(
    'archive-old-applications',
    '0 4 * * 0', -- Run at 4 AM every Sunday
    $$UPDATE public.applications SET is_archived = true WHERE application_date < NOW() - INTERVAL '1 year' AND status NOT IN ('accepted', 'interview')$$
);

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================

-- Additional composite indexes for common queries
CREATE INDEX idx_applications_user_status_date ON public.applications(user_id, status, application_date DESC);
CREATE INDEX idx_jobs_active_posted ON public.jobs(is_active, posted_date DESC) WHERE is_active = true;
CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id, is_read, created_at DESC) WHERE is_read = false;

-- Full-text search indexes
CREATE INDEX idx_jobs_title_search ON public.jobs USING gin(to_tsvector('english', title));
CREATE INDEX idx_jobs_description_search ON public.jobs USING gin(to_tsvector('english', description));
CREATE INDEX idx_companies_name_search ON public.companies USING gin(to_tsvector('english', name));

-- ============================================
-- GRANT PERMISSIONS
-- ============================================

-- Grant authenticated users access to their own data
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Grant service role full access
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;