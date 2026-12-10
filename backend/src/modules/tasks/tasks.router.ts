import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth, optionalAuth } from '../../middleware/auth';
import * as tasksService from './tasks.service';
import {
  CreateMilestoneSchema,
  UpdateMilestoneSchema,
  CreateTaskSchema,
  UpdateTaskSchema,
  ListTasksSchema,
  AssignTaskSchema,
} from './tasks.schema';

const router = Router();

// ===========================================================================
// MILESTONES
// ===========================================================================

// GET /tasks/milestones?projectId=
router.get('/milestones', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const projectId = req.query.projectId as string;
    if (!projectId) return res.status(400).json({ error: 'projectId is required', code: 'VALIDATION_ERROR' });
    const milestones = await tasksService.listMilestones(projectId);
    res.json({ data: milestones });
  } catch (err) {
    next(err);
  }
});

// POST /tasks/milestones
router.post('/milestones', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const input = CreateMilestoneSchema.parse(req.body);
    const milestone = await tasksService.createMilestone(req.user!.sub, input);
    res.status(201).json({ data: milestone });
  } catch (err) {
    next(err);
  }
});

// PATCH /tasks/milestones/:id
router.patch('/milestones/:id', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const input = UpdateMilestoneSchema.parse(req.body);
    const updated = await tasksService.updateMilestone(req.params.id, req.user!.sub, input);
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

// PATCH /tasks/milestones/:id/complete
router.patch('/milestones/:id/complete', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const updated = await tasksService.completeMilestone(req.params.id, req.user!.sub);
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

// DELETE /tasks/milestones/:id
router.delete('/milestones/:id', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await tasksService.deleteMilestone(req.params.id, req.user!.sub);
    res.json({ data: { message: 'Milestone deleted' } });
  } catch (err) {
    next(err);
  }
});

// ===========================================================================
// TASKS
// ===========================================================================

// GET /tasks?projectId=&milestoneId=&status=&assigneeId=
router.get('/', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const input = ListTasksSchema.parse(req.query);
    const tasks = await tasksService.listTasks(input);
    res.json({ data: tasks });
  } catch (err) {
    next(err);
  }
});

// POST /tasks
router.post('/', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const input = CreateTaskSchema.parse(req.body);
    const task = await tasksService.createTask(req.user!.sub, input);
    res.status(201).json({ data: task });
  } catch (err) {
    next(err);
  }
});

// GET /tasks/:id
router.get('/:id', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const task = await tasksService.getTaskById(req.params.id);
    res.json({ data: task });
  } catch (err) {
    next(err);
  }
});

// PATCH /tasks/:id
router.patch('/:id', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const input = UpdateTaskSchema.parse(req.body);
    const updated = await tasksService.updateTask(req.params.id, req.user!.sub, input);
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

// DELETE /tasks/:id
router.delete('/:id', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await tasksService.deleteTask(req.params.id, req.user!.sub);
    res.json({ data: { message: 'Task deleted' } });
  } catch (err) {
    next(err);
  }
});

// POST /tasks/:id/assign
router.post('/:id/assign', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const input = AssignTaskSchema.parse(req.body);
    const updated = await tasksService.assignTask(req.params.id, input.userId, req.user!.sub);
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

// DELETE /tasks/:id/assign/:userId
router.delete('/:id/assign/:userId', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const updated = await tasksService.unassignTask(req.params.id, req.params.userId, req.user!.sub);
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

// ===========================================================================
// PROJECT MEMBER MANAGEMENT (accessed via /tasks/members for simplicity)
// ===========================================================================

// PATCH /tasks/projects/:projectId/members/:memberId
router.patch('/projects/:projectId/members/:memberId', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { role, contribution } = req.body as { role?: string; contribution?: string };
    await tasksService.updateProjectMember(req.params.projectId, req.params.memberId, req.user!.sub, { role, contribution });
    res.json({ data: { message: 'Member updated' } });
  } catch (err) {
    next(err);
  }
});

// DELETE /tasks/projects/:projectId/members/:memberId
router.delete('/projects/:projectId/members/:memberId', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await tasksService.removeProjectMember(req.params.projectId, req.params.memberId, req.user!.sub);
    res.json({ data: { message: 'Member removed from project' } });
  } catch (err) {
    next(err);
  }
});

export default router;
