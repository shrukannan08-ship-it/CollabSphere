-- =============================================================================
-- Migration 005: Project Resources (file uploads + external links)
-- =============================================================================

CREATE TABLE project_resources (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id   UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  uploaded_by  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  description  TEXT,
  resource_type TEXT NOT NULL DEFAULT 'file',  -- 'file' | 'link'
  url          TEXT NOT NULL,          -- file path or external URL
  mime_type    TEXT,                   -- for uploaded files
  file_size    BIGINT,                 -- bytes, for uploaded files
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_project_resources_project ON project_resources (project_id);
CREATE INDEX idx_project_resources_uploader ON project_resources (uploaded_by);
