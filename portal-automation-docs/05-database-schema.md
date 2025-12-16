# Database Schema Design

## 🗄️ Database Architecture

### **Database Choice**
- **Primary Database**: PostgreSQL (ACID compliance, JSON support, encryption)
- **Session Storage**: Redis (browser sessions, job queues)
- **File Metadata**: PostgreSQL with full-text search
- **Audit Logs**: PostgreSQL with partitioning

## 📊 Entity Relationship Diagram

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│    Users    │────│   Portals   │────│ Credentials │    │ Portal Jobs │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
        │                   │                                      │
        │                   │                                      │
        ▼                   ▼                                      ▼
┌─────────────┐    ┌─────────────┐                        ┌─────────────┐
│User Sessions│    │Portal Config│                        │ Job Results │
└─────────────┘    └─────────────┘                        └─────────────┘
                            │                                      │
                            ▼                                      ▼
                   ┌─────────────┐                        ┌─────────────┐
                   │ AI Prompts  │                        │Downloaded   │
                   └─────────────┘                        │    Files    │
                                                          └─────────────┘
```

## 📋 Table Definitions

### **1. Users Table**
```sql
CREATE TABLE users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    role VARCHAR(50) DEFAULT 'user', -- 'admin', 'user', 'viewer'
    organization_id UUID,
    is_active BOOLEAN DEFAULT true,
    email_verified BOOLEAN DEFAULT false,
    two_factor_enabled BOOLEAN DEFAULT false,
    
    -- Settings
    preferences JSONB DEFAULT '{}',
    notification_settings JSONB DEFAULT '{
        "email_on_completion": true,
        "email_on_failure": true,
        "slack_notifications": false
    }',
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    last_login_at TIMESTAMP WITH TIME ZONE,
    login_count INTEGER DEFAULT 0
);

-- Indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_organization ON users(organization_id);
CREATE INDEX idx_users_active ON users(is_active);
```

### **2. Portals Table**
```sql
CREATE TABLE portals (
    portal_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    
    -- Basic Info
    name VARCHAR(200) NOT NULL,
    url VARCHAR(500) NOT NULL,
    category VARCHAR(100), -- 'vendor', 'government', 'financial', 'other'
    description TEXT,
    
    -- Configuration
    login_instructions JSONB NOT NULL DEFAULT '[]',
    navigation_instructions JSONB NOT NULL DEFAULT '[]',
    download_instructions JSONB NOT NULL DEFAULT '[]',
    
    -- Portal Characteristics
    portal_quirks JSONB DEFAULT '{
        "has_pagination": false,
        "session_timeout_minutes": 30,
        "requires_2fa": false,
        "download_folder": "default",
        "has_captcha": false,
        "max_concurrent_downloads": 5
    }',
    
    -- Default Download Settings
    default_download_criteria JSONB DEFAULT '{
        "file_patterns": [],
        "date_filters": [],
        "max_files_per_run": 50,
        "file_size_limits": {}
    }',
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    last_successful_run TIMESTAMP WITH TIME ZONE,
    last_test_date TIMESTAMP WITH TIME ZONE,
    success_rate DECIMAL(5,2) DEFAULT 0.00,
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Indexes
CREATE INDEX idx_portals_user ON portals(user_id);
CREATE INDEX idx_portals_active ON portals(is_active);
CREATE INDEX idx_portals_category ON portals(category);
```

### **3. Portal Credentials Table**
```sql
CREATE TABLE portal_credentials (
    credential_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    portal_id UUID NOT NULL REFERENCES portals(portal_id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    
    -- Credential Data (Encrypted)
    username_encrypted BYTEA,
    password_encrypted BYTEA,
    totp_secret_encrypted BYTEA,
    
    -- Additional Auth Data
    login_method VARCHAR(50) DEFAULT 'username_password', -- 'sso', 'certificate'
    sso_config JSONB,
    certificate_data BYTEA,
    
    -- Security
    encryption_key_id VARCHAR(100) NOT NULL,
    last_rotation_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
    rotation_required BOOLEAN DEFAULT false,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    last_tested TIMESTAMP WITH TIME ZONE,
    test_result VARCHAR(50), -- 'success', 'failed', 'pending'
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Indexes
CREATE INDEX idx_credentials_portal ON portal_credentials(portal_id);
CREATE INDEX idx_credentials_user ON portal_credentials(user_id);
CREATE UNIQUE INDEX idx_credentials_portal_user ON portal_credentials(portal_id, user_id);
```

### **4. Portal Jobs Table**
```sql
CREATE TABLE portal_jobs (
    job_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    portal_id UUID NOT NULL REFERENCES portals(portal_id) ON DELETE CASCADE,
    
    -- Job Configuration
    job_name VARCHAR(200) NOT NULL,
    job_type VARCHAR(50) DEFAULT 'download', -- 'download', 'test', 'sync'
    
    -- Schedule Information
    schedule_type VARCHAR(50) DEFAULT 'once', -- 'once', 'daily', 'weekly', 'monthly', 'cron'
    schedule_config JSONB DEFAULT '{}',
    next_run_time TIMESTAMP WITH TIME ZONE,
    
    -- Download Criteria
    download_criteria JSONB NOT NULL DEFAULT '{}',
    
    -- Job Status
    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'running', 'completed', 'failed', 'cancelled'
    priority INTEGER DEFAULT 5, -- 1-10, higher = more priority
    
    -- Execution Details
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    execution_time_seconds INTEGER,
    
    -- Results Summary
    files_discovered INTEGER DEFAULT 0,
    files_downloaded INTEGER DEFAULT 0,
    files_failed INTEGER DEFAULT 0,
    total_size_bytes BIGINT DEFAULT 0,
    
    -- Error Information
    error_message TEXT,
    error_type VARCHAR(100),
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Indexes
CREATE INDEX idx_jobs_user ON portal_jobs(user_id);
CREATE INDEX idx_jobs_portal ON portal_jobs(portal_id);
CREATE INDEX idx_jobs_status ON portal_jobs(status);
CREATE INDEX idx_jobs_next_run ON portal_jobs(next_run_time);
CREATE INDEX idx_jobs_created ON portal_jobs(created_at);
```

### **5. Downloaded Files Table**
```sql
CREATE TABLE downloaded_files (
    file_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID NOT NULL REFERENCES portal_jobs(job_id) ON DELETE CASCADE,
    portal_id UUID NOT NULL REFERENCES portals(portal_id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    
    -- File Information
    original_filename VARCHAR(500) NOT NULL,
    stored_filename VARCHAR(500) NOT NULL,
    file_path VARCHAR(1000) NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    file_type VARCHAR(100),
    mime_type VARCHAR(200),
    
    -- File Hash for Deduplication
    file_hash_sha256 VARCHAR(64),
    
    -- Download Details
    download_url TEXT,
    download_timestamp TIMESTAMP WITH TIME ZONE DEFAULT now(),
    download_duration_ms INTEGER,
    
    -- File Metadata from Portal
    portal_metadata JSONB DEFAULT '{}', -- date modified, category, etc.
    
    -- Processing Status
    status VARCHAR(50) DEFAULT 'downloaded', -- 'downloaded', 'processed', 'archived', 'deleted'
    virus_scan_result VARCHAR(50), -- 'clean', 'infected', 'pending'
    
    -- Organization
    category VARCHAR(100),
    tags TEXT[],
    
    -- Access Control
    is_sensitive BOOLEAN DEFAULT false,
    access_level VARCHAR(50) DEFAULT 'normal', -- 'normal', 'restricted', 'confidential'
    
    -- Retention
    retention_until TIMESTAMP WITH TIME ZONE,
    archived_at TIMESTAMP WITH TIME ZONE,
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Indexes
CREATE INDEX idx_files_job ON downloaded_files(job_id);
CREATE INDEX idx_files_portal ON downloaded_files(portal_id);
CREATE INDEX idx_files_user ON downloaded_files(user_id);
CREATE INDEX idx_files_filename ON downloaded_files(original_filename);
CREATE INDEX idx_files_hash ON downloaded_files(file_hash_sha256);
CREATE INDEX idx_files_download_date ON downloaded_files(download_timestamp);
CREATE INDEX idx_files_category ON downloaded_files(category);
```

### **6. Job Execution Logs Table**
```sql
CREATE TABLE job_execution_logs (
    log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID NOT NULL REFERENCES portal_jobs(job_id) ON DELETE CASCADE,
    
    -- Log Entry Details
    log_level VARCHAR(20) NOT NULL, -- 'debug', 'info', 'warning', 'error'
    message TEXT NOT NULL,
    component VARCHAR(100), -- 'browser', 'ai_model', 'controller', 'downloader'
    
    -- Execution Context
    step_name VARCHAR(200),
    step_number INTEGER,
    action_taken VARCHAR(500),
    
    -- AI Analysis Data
    ai_confidence DECIMAL(4,3),
    screenshot_path VARCHAR(500),
    ai_reasoning TEXT,
    
    -- Performance Metrics
    execution_time_ms INTEGER,
    memory_usage_mb INTEGER,
    
    -- Error Details
    error_code VARCHAR(100),
    stack_trace TEXT,
    
    -- Metadata
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Indexes
CREATE INDEX idx_logs_job ON job_execution_logs(job_id);
CREATE INDEX idx_logs_timestamp ON job_execution_logs(timestamp);
CREATE INDEX idx_logs_level ON job_execution_logs(log_level);
CREATE INDEX idx_logs_component ON job_execution_logs(component);

-- Partition by month for performance
CREATE TABLE job_execution_logs_y2024m01 PARTITION OF job_execution_logs
    FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');
```

### **7. User Sessions Table**
```sql
CREATE TABLE user_sessions (
    session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    
    -- Session Data
    session_token VARCHAR(255) UNIQUE NOT NULL,
    refresh_token VARCHAR(255) UNIQUE,
    
    -- Session Info
    ip_address INET,
    user_agent TEXT,
    device_fingerprint VARCHAR(255),
    
    -- Security
    is_active BOOLEAN DEFAULT true,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    last_activity TIMESTAMP WITH TIME ZONE DEFAULT now(),
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Indexes
CREATE INDEX idx_sessions_user ON user_sessions(user_id);
CREATE INDEX idx_sessions_token ON user_sessions(session_token);
CREATE INDEX idx_sessions_expires ON user_sessions(expires_at);
```

## 🔐 Security Features

### **1. Encryption Configuration**
```sql
-- Encryption key management table
CREATE TABLE encryption_keys (
    key_id VARCHAR(100) PRIMARY KEY,
    key_data_encrypted BYTEA NOT NULL,
    algorithm VARCHAR(50) NOT NULL DEFAULT 'AES-256-GCM',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    expires_at TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN DEFAULT true
);

-- Functions for credential encryption/decryption
CREATE OR REPLACE FUNCTION encrypt_credential(
    plaintext TEXT,
    key_id VARCHAR(100)
) RETURNS BYTEA AS $$
    -- Implementation would use pgcrypto extension
    -- This is a placeholder for the actual encryption logic
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### **2. Audit Trail**
```sql
CREATE TABLE audit_logs (
    audit_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(user_id),
    
    -- Action Details
    action VARCHAR(100) NOT NULL, -- 'login', 'create_portal', 'run_job', etc.
    table_name VARCHAR(100),
    record_id UUID,
    
    -- Change Details
    old_values JSONB,
    new_values JSONB,
    
    -- Context
    ip_address INET,
    user_agent TEXT,
    session_id UUID,
    
    -- Metadata
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Indexes
CREATE INDEX idx_audit_user ON audit_logs(user_id);
CREATE INDEX idx_audit_action ON audit_logs(action);
CREATE INDEX idx_audit_timestamp ON audit_logs(timestamp);
```

## 🚀 Performance Optimizations

### **1. Database Partitioning**
```sql
-- Partition job logs by month
CREATE TABLE job_execution_logs (
    -- ... columns ...
) PARTITION BY RANGE (timestamp);

-- Create monthly partitions
CREATE TABLE job_logs_2024_01 PARTITION OF job_execution_logs
    FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');
```

### **2. Materialized Views**
```sql
-- Portal performance summary
CREATE MATERIALIZED VIEW portal_performance_summary AS
SELECT 
    p.portal_id,
    p.name,
    COUNT(j.job_id) as total_jobs,
    AVG(j.execution_time_seconds) as avg_execution_time,
    SUM(j.files_downloaded) as total_files_downloaded,
    (SUM(CASE WHEN j.status = 'completed' THEN 1 ELSE 0 END)::FLOAT / 
     COUNT(j.job_id)) * 100 as success_rate_percent
FROM portals p
LEFT JOIN portal_jobs j ON p.portal_id = j.portal_id
WHERE j.created_at >= now() - interval '30 days'
GROUP BY p.portal_id, p.name;

-- Refresh schedule
CREATE UNIQUE INDEX ON portal_performance_summary (portal_id);
```

### **3. Connection Pooling Configuration**
```sql
-- Recommended connection pool settings
-- max_connections = 200
-- shared_buffers = 1GB
-- effective_cache_size = 4GB
-- work_mem = 64MB
-- maintenance_work_mem = 512MB
```

## 📊 Sample Data

### **Sample Portal Configuration**
```sql
INSERT INTO portals (user_id, name, url, category, login_instructions, portal_quirks) VALUES (
    'user-uuid-here',
    'Vendor Portal Alpha',
    'https://vendor.example.com/login',
    'vendor',
    '[
        {"step": 1, "action": "click", "description": "Click username field at top-left"},
        {"step": 2, "action": "type", "description": "Enter username"},
        {"step": 3, "action": "click", "description": "Click password field"},
        {"step": 4, "action": "type", "description": "Enter password"},
        {"step": 5, "action": "click", "description": "Click blue Sign In button"},
        {"step": 6, "action": "wait", "description": "Wait for dashboard to load"}
    ]',
    '{
        "has_pagination": true,
        "session_timeout_minutes": 30,
        "requires_2fa": false,
        "max_pages": 10,
        "download_folder": "default"
    }'
);
``` 