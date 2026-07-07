-- Native Postgres 13+ UUID function (gen_random_uuid()) is used instead of uuid-ossp

-- Audit logs table (immutable)
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    action TEXT NOT NULL,
    resource TEXT NOT NULL,
    resource_id TEXT,
    ip_address TEXT,
    user_agent TEXT,
    details JSONB,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    integrity_hash TEXT NOT NULL
);

-- Providers table
CREATE TABLE providers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    npi_number TEXT UNIQUE NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    specialties TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Credentials table
CREATE TABLE credentials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_id UUID NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('license', 'certification', 'education')),
    name TEXT NOT NULL,
    issuing_authority TEXT NOT NULL,
    license_number TEXT,
    issue_date DATE NOT NULL,
    expiry_date DATE NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('active', 'expired', 'pending', 'revoked')),
    file_id UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Payers table
CREATE TABLE payers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('commercial', 'medicare', 'medicaid', 'managed-care')),
    state TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Payer forms table
CREATE TABLE payer_forms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payer_id UUID NOT NULL REFERENCES payers(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    version TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('pdf', 'portal')),
    form_fields JSONB NOT NULL,
    template_file_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enrollments table
CREATE TABLE enrollments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_id UUID NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
    payer_id UUID NOT NULL REFERENCES payers(id),
    status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'in-review', 'approved', 'rejected', 'action-required')),
    submission_date TIMESTAMP WITH TIME ZONE,
    approval_date TIMESTAMP WITH TIME ZONE,
    payer_reference TEXT,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enrollment documents table
CREATE TABLE enrollment_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enrollment_id UUID NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
    document_type TEXT NOT NULL CHECK (document_type IN ('cv', 'license', 'certification', 'w9', 'voided-check', 'other')),
    file_name TEXT NOT NULL,
    file_url TEXT NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processed', 'rejected')),
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    processed_at TIMESTAMP WITH TIME ZONE,
    ai_extracted_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enrollment milestones table
CREATE TABLE enrollment_milestones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enrollment_id UUID NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in-progress', 'completed', 'blocked')),
    due_date DATE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Portal memories table
CREATE TABLE portal_memories (
    payer_id UUID PRIMARY KEY REFERENCES payers(id) ON DELETE CASCADE,
    portal_credentials JSONB,
    last_sync_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Portal edge cases table
CREATE TABLE portal_edge_cases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payer_id UUID NOT NULL REFERENCES payers(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    solution TEXT NOT NULL,
    tags TEXT[] DEFAULT '{}',
    discovered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- EHR configurations table
CREATE TABLE ehr_configurations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    system_type TEXT NOT NULL CHECK (system_type IN ('epic', 'athena', 'cerner', 'other')),
    api_base_url TEXT NOT NULL,
    client_id TEXT NOT NULL,
    client_secret TEXT NOT NULL,
    organization_id TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    last_sync_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_providers_user_id ON providers(user_id);
CREATE INDEX idx_credentials_provider_id ON credentials(provider_id);
CREATE INDEX idx_credentials_expiry_date ON credentials(expiry_date);
CREATE INDEX idx_enrollments_provider_id ON enrollments(provider_id);
CREATE INDEX idx_enrollments_payer_id ON enrollments(payer_id);
CREATE INDEX idx_enrollments_status ON enrollments(status);
CREATE INDEX idx_documents_enrollment_id ON enrollment_documents(enrollment_id);
CREATE INDEX idx_milestones_enrollment_id ON enrollment_milestones(enrollment_id);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp);

-- Enable Row Level Security
ALTER TABLE providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE enrollment_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE enrollment_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE ehr_configurations ENABLE ROW LEVEL SECURITY;

-- =========================================================================
-- RLS Policies
-- =========================================================================

-- PROVIDERS Policies
CREATE POLICY "Users can view own providers" ON providers FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own providers" ON providers FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own providers" ON providers FOR UPDATE USING (auth.uid() = user_id);

-- CREDENTIALS Policies
CREATE POLICY "Users can view own credentials" ON credentials 
    FOR SELECT USING (EXISTS (SELECT 1 FROM providers WHERE providers.id = credentials.provider_id AND providers.user_id = auth.uid()));
CREATE POLICY "Users can insert own credentials" ON credentials 
    FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM providers WHERE providers.id = credentials.provider_id AND providers.user_id = auth.uid()));
CREATE POLICY "Users can update own credentials" ON credentials 
    FOR UPDATE USING (EXISTS (SELECT 1 FROM providers WHERE providers.id = credentials.provider_id AND providers.user_id = auth.uid()));

-- ENROLLMENTS Policies
CREATE POLICY "Users can view own enrollments" ON enrollments 
    FOR SELECT USING (EXISTS (SELECT 1 FROM providers WHERE providers.id = enrollments.provider_id AND providers.user_id = auth.uid()));
CREATE POLICY "Users can insert own enrollments" ON enrollments 
    FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM providers WHERE providers.id = enrollments.provider_id AND providers.user_id = auth.uid()));
CREATE POLICY "Users can update own enrollments" ON enrollments 
    FOR UPDATE USING (EXISTS (SELECT 1 FROM providers WHERE providers.id = enrollments.provider_id AND providers.user_id = auth.uid()));

-- ENROLLMENT DOCUMENTS Policies
CREATE POLICY "Users can view own enrollment docs" ON enrollment_documents 
    FOR SELECT USING (EXISTS (SELECT 1 FROM enrollments JOIN providers ON enrollments.provider_id = providers.id WHERE enrollments.id = enrollment_documents.enrollment_id AND providers.user_id = auth.uid()));
CREATE POLICY "Users can insert own enrollment docs" ON enrollment_documents 
    FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM enrollments JOIN providers ON enrollments.provider_id = providers.id WHERE enrollments.id = enrollment_documents.enrollment_id AND providers.user_id = auth.uid()));

-- ENROLLMENT MILESTONES Policies
CREATE POLICY "Users can view own milestones" ON enrollment_milestones 
    FOR SELECT USING (EXISTS (SELECT 1 FROM enrollments JOIN providers ON enrollments.provider_id = providers.id WHERE enrollments.id = enrollment_milestones.enrollment_id AND providers.user_id = auth.uid()));

-- EHR CONFIGURATIONS Policies
CREATE POLICY "Users can manage own EHR" ON ehr_configurations 
    FOR ALL USING (auth.uid() = user_id);

-- =========================================================================
-- Functions & Triggers
-- =========================================================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_providers_updated_at BEFORE UPDATE ON providers FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_credentials_updated_at BEFORE UPDATE ON credentials FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_enrollments_updated_at BEFORE UPDATE ON enrollments FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_payer_forms_updated_at BEFORE UPDATE ON payer_forms FOR EACH ROW EXECUTE FUNCTION update_updated_at();
