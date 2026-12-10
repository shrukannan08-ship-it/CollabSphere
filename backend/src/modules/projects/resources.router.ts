import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { requireAuth } from '../../middleware/auth';
import { createError } from '../../middleware/errors';
import * as resourcesService from './resources.service';
import config from '../../config';

const router = Router();

// ---------------------------------------------------------------------------
// Multer disk storage — project-resource uploads
// ---------------------------------------------------------------------------

// Allowed MIME types for project resources (broader than avatar uploads)
const ALLOWED_RESOURCE_TYPES = new Set([
  'image/jpeg', 'image/png', 'image/webp', 'image/gif',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain', 'text/markdown', 'text/csv',
  'application/zip', 'application/x-zip-compressed',
  'application/json',
]);

const resourcesDir = path.join(config.uploads.dir, 'resources');
if (!fs.existsSync(resourcesDir)) {
  fs.mkdirSync(resourcesDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, resourcesDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uuidv4()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: (config.uploads.maxSizeMb || 20) * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_RESOURCE_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(createError(`File type ${file.mimetype} is not allowed`, 400, 'UNSUPPORTED_FILE_TYPE') as unknown as null, false);
    }
  },
});

// ---------------------------------------------------------------------------
// GET /resources?projectId=  — list resources (member only)
// ---------------------------------------------------------------------------
router.get('/', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { projectId } = req.query as { projectId?: string };
    if (!projectId) return res.status(400).json({ error: 'projectId is required', code: 'VALIDATION_ERROR' });
    const resources = await resourcesService.listResources(projectId, req.user!.sub);
    res.json({ data: resources });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// POST /resources/upload?projectId=  — upload a file (member only)
// ---------------------------------------------------------------------------
router.post('/upload', requireAuth, upload.single('file'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { projectId, name, description } = req.body as { projectId?: string; name?: string; description?: string };
    if (!projectId) return res.status(400).json({ error: 'projectId is required', code: 'VALIDATION_ERROR' });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded', code: 'VALIDATION_ERROR' });

    const resourceName = (name?.trim()) || req.file.originalname;
    // Store relative path so it's served via /uploads/resources/<filename>
    const relativePath = `resources/${req.file.filename}`;

    const resource = await resourcesService.addFileResource(projectId, req.user!.sub, {
      name: resourceName,
      description: description || null,
      filePath: relativePath,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
    });

    res.status(201).json({ data: resource });
  } catch (err) {
    // Clean up uploaded file if service throws
    if (req.file) {
      fs.unlink(req.file.path, () => {});
    }
    next(err);
  }
});

// ---------------------------------------------------------------------------
// POST /resources/link  — add an external link (member only)
// ---------------------------------------------------------------------------
router.post('/link', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { projectId, name, description, url } = req.body as {
      projectId?: string; name?: string; description?: string; url?: string;
    };
    if (!projectId) return res.status(400).json({ error: 'projectId is required', code: 'VALIDATION_ERROR' });
    if (!name?.trim()) return res.status(400).json({ error: 'name is required', code: 'VALIDATION_ERROR' });
    if (!url?.trim()) return res.status(400).json({ error: 'url is required', code: 'VALIDATION_ERROR' });

    const resource = await resourcesService.addLinkResource(projectId, req.user!.sub, {
      name: name.trim(),
      description: description?.trim() || null,
      url: url.trim(),
    });

    res.status(201).json({ data: resource });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// DELETE /resources/:id  — delete resource (uploader or project owner only)
// ---------------------------------------------------------------------------
router.delete('/:id', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await resourcesService.deleteResource(req.params.id, req.user!.sub);
    res.json({ data: { message: 'Resource deleted' } });
  } catch (err) {
    next(err);
  }
});

export default router;
