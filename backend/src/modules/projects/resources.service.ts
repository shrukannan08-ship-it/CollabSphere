import { query, queryOne } from '../../lib/db';
import { createError } from '../../middleware/errors';
import path from 'path';
import fs from 'fs/promises';
import config from '../../config';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ResourceDetail {
  id: string;
  projectId: string;
  uploadedBy: string;
  uploaderName: string | null;
  uploaderUsername: string | null;
  uploaderAvatarUrl: string | null;
  name: string;
  description: string | null;
  resourceType: 'file' | 'link';
  url: string;
  mimeType: string | null;
  fileSize: number | null;
  createdAt: string;
  updatedAt: string;
}

function mapRow(r: Record<string, unknown>): ResourceDetail {
  return {
    id: r.id as string,
    projectId: r.project_id as string,
    uploadedBy: r.uploaded_by as string,
    uploaderName: (r.uploader_name as string) || null,
    uploaderUsername: (r.uploader_username as string) || null,
    uploaderAvatarUrl: (r.uploader_avatar_url as string) || null,
    name: r.name as string,
    description: (r.description as string) || null,
    resourceType: (r.resource_type as 'file' | 'link') || 'file',
    url: r.url as string,
    mimeType: (r.mime_type as string) || null,
    fileSize: r.file_size != null ? Number(r.file_size) : null,
    createdAt: new Date(r.created_at as Date).toISOString(),
    updatedAt: new Date(r.updated_at as Date).toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Helpers: check project membership
// ---------------------------------------------------------------------------

async function assertProjectMember(projectId: string, userId: string): Promise<void> {
  // Owner or accepted member
  const row = await queryOne<{ ok: boolean }>(
    `SELECT TRUE AS ok
     FROM projects p
     WHERE p.id = $1 AND (
       p.created_by = $2
       OR EXISTS (
         SELECT 1 FROM project_members pm
         WHERE pm.project_id = p.id AND pm.user_id = $2 AND pm.left_at IS NULL
       )
     )`,
    [projectId, userId]
  );
  if (!row) throw createError('Not a project member', 403, 'FORBIDDEN');
}

// ---------------------------------------------------------------------------
// List resources for a project (members only)
// ---------------------------------------------------------------------------

export async function listResources(projectId: string, viewerId: string): Promise<ResourceDetail[]> {
  await assertProjectMember(projectId, viewerId);

  const rows = await query<Record<string, unknown>>(
    `SELECT
       pr.*,
       sp.full_name AS uploader_name,
       sp.username  AS uploader_username,
       sp.avatar_url AS uploader_avatar_url
     FROM project_resources pr
     LEFT JOIN student_profiles sp ON sp.user_id = pr.uploaded_by
     WHERE pr.project_id = $1
     ORDER BY pr.created_at DESC`,
    [projectId]
  );

  return rows.map(mapRow);
}

// ---------------------------------------------------------------------------
// Add an uploaded file resource
// ---------------------------------------------------------------------------

export async function addFileResource(
  projectId: string,
  userId: string,
  opts: {
    name: string;
    description?: string | null;
    filePath: string;
    mimeType: string;
    fileSize: number;
  }
): Promise<ResourceDetail> {
  await assertProjectMember(projectId, userId);

  const row = await queryOne<Record<string, unknown>>(
    `INSERT INTO project_resources
       (project_id, uploaded_by, name, description, resource_type, url, mime_type, file_size)
     VALUES ($1, $2, $3, $4, 'file', $5, $6, $7)
     RETURNING *`,
    [projectId, userId, opts.name.trim(), opts.description?.trim() || null, opts.filePath, opts.mimeType, opts.fileSize]
  );

  const full = await queryOne<Record<string, unknown>>(
    `SELECT pr.*, sp.full_name AS uploader_name, sp.username AS uploader_username, sp.avatar_url AS uploader_avatar_url
     FROM project_resources pr LEFT JOIN student_profiles sp ON sp.user_id = pr.uploaded_by
     WHERE pr.id = $1`,
    [(row!.id as string)]
  );

  return mapRow(full!);
}

// ---------------------------------------------------------------------------
// Add an external link resource
// ---------------------------------------------------------------------------

export async function addLinkResource(
  projectId: string,
  userId: string,
  opts: {
    name: string;
    description?: string | null;
    url: string;
  }
): Promise<ResourceDetail> {
  await assertProjectMember(projectId, userId);

  if (!opts.url.startsWith('http://') && !opts.url.startsWith('https://')) {
    throw createError('URL must start with http:// or https://', 400, 'VALIDATION_ERROR');
  }

  const row = await queryOne<Record<string, unknown>>(
    `INSERT INTO project_resources
       (project_id, uploaded_by, name, description, resource_type, url)
     VALUES ($1, $2, $3, $4, 'link', $5)
     RETURNING *`,
    [projectId, userId, opts.name.trim(), opts.description?.trim() || null, opts.url.trim()]
  );

  const full = await queryOne<Record<string, unknown>>(
    `SELECT pr.*, sp.full_name AS uploader_name, sp.username AS uploader_username, sp.avatar_url AS uploader_avatar_url
     FROM project_resources pr LEFT JOIN student_profiles sp ON sp.user_id = pr.uploaded_by
     WHERE pr.id = $1`,
    [(row!.id as string)]
  );

  return mapRow(full!);
}

// ---------------------------------------------------------------------------
// Delete a resource (uploader or project owner only)
// ---------------------------------------------------------------------------

export async function deleteResource(resourceId: string, userId: string): Promise<void> {
  const resource = await queryOne<Record<string, unknown>>(
    `SELECT pr.*, p.created_by AS project_owner
     FROM project_resources pr
     JOIN projects p ON p.id = pr.project_id
     WHERE pr.id = $1`,
    [resourceId]
  );

  if (!resource) throw createError('Resource not found', 404, 'NOT_FOUND');

  const isUploader = resource.uploaded_by === userId;
  const isOwner = resource.project_owner === userId;
  if (!isUploader && !isOwner) throw createError('Not authorized to delete this resource', 403, 'FORBIDDEN');

  // If it's a file on disk, clean it up
  if (resource.resource_type === 'file' && resource.url) {
    const diskPath = path.join(config.uploads.dir, resource.url as string);
    try {
      await fs.unlink(diskPath);
    } catch {
      // File may already be gone — not fatal
    }
  }

  await query(`DELETE FROM project_resources WHERE id = $1`, [resourceId]);
}
