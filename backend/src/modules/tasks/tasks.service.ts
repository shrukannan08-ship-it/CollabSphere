import { query, queryOne, withTransaction } from '../../lib/db';
import { createError } from '../../middleware/errors';
import { logActivity } from '../projects/projects.service';
import type {
  CreateMilestoneInput,
  UpdateMilestoneInput,
  CreateTaskInput,
  UpdateTaskInput,
  ListTasksInput,
} from './tasks.schema';

// ---------------------------------------------------------------------------
// Interfaces
// ---------------------------------------------------------------------------
export interface MilestoneDetail {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  completedAt: string | null;
  createdBy: string;
  creatorName: string;
  taskCount: number;
  doneCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface TaskAssignee {
  userId: string;
  fullName: string;
  username: string;
  avatarUrl: string | null;
}

export interface TaskDetail {
  id: string;
  projectId: string;
  milestoneId: string | null;
  milestoneTitle: string | null;
  title: string;
  description: string | null;
  status: 'todo' | 'in_progress' | 'done' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  dueDate: string | null;
  completedAt: string | null;
  createdBy: string;
  creatorName: string;
  creatorUsername: string;
  assignees: TaskAssignee[];
  createdAt: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
async function assertProjectMember(projectId: string, userId: string): Promise<void> {
  const row = await queryOne<{ id: string }>(
    `SELECT id FROM project_members WHERE project_id = $1 AND user_id = $2 AND left_at IS NULL
     UNION
     SELECT id FROM projects WHERE id = $1 AND created_by = $2
     LIMIT 1`,
    [projectId, userId]
  );
  if (!row) throw createError('You must be a project member to perform this action', 403, 'FORBIDDEN');
}

async function assertProjectOwner(projectId: string, userId: string): Promise<void> {
  const row = await queryOne<{ id: string }>(
    `SELECT id FROM projects WHERE id = $1 AND created_by = $2`,
    [projectId, userId]
  );
  if (!row) throw createError('Only the project owner can perform this action', 403, 'FORBIDDEN');
}

async function getTaskAssignees(taskId: string): Promise<TaskAssignee[]> {
  const rows = await query<Record<string, unknown>>(
    `SELECT ta.user_id, sp.full_name, sp.username, sp.avatar_url
     FROM task_assignments ta
     LEFT JOIN student_profiles sp ON sp.user_id = ta.user_id
     WHERE ta.task_id = $1
     ORDER BY ta.assigned_at`,
    [taskId]
  );
  return rows.map((r) => ({
    userId: r.user_id as string,
    fullName: (r.full_name as string) || 'Student',
    username: (r.username as string) || '',
    avatarUrl: (r.avatar_url as string) || null,
  }));
}

function mapTaskRow(row: Record<string, unknown>, assignees: TaskAssignee[] = []): TaskDetail {
  return {
    id: row.id as string,
    projectId: row.project_id as string,
    milestoneId: (row.milestone_id as string) || null,
    milestoneTitle: (row.milestone_title as string) || null,
    title: row.title as string,
    description: (row.description as string) || null,
    status: row.status as TaskDetail['status'],
    priority: row.priority as TaskDetail['priority'],
    dueDate: row.due_date ? new Date(row.due_date as Date).toISOString() : null,
    completedAt: row.completed_at ? new Date(row.completed_at as Date).toISOString() : null,
    createdBy: row.created_by as string,
    creatorName: (row.creator_name as string) || 'Student',
    creatorUsername: (row.creator_username as string) || '',
    assignees,
    createdAt: new Date(row.created_at as Date).toISOString(),
    updatedAt: new Date(row.updated_at as Date).toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Milestones
// ---------------------------------------------------------------------------
export async function listMilestones(projectId: string): Promise<MilestoneDetail[]> {
  const rows = await query<Record<string, unknown>>(
    `SELECT
       m.*,
       sp.full_name AS creator_name,
       COUNT(t.id) AS task_count,
       COUNT(t.id) FILTER (WHERE t.status = 'done') AS done_count
     FROM milestones m
     LEFT JOIN student_profiles sp ON sp.user_id = m.created_by
     LEFT JOIN tasks t ON t.milestone_id = m.id
     WHERE m.project_id = $1
     GROUP BY m.id, sp.full_name
     ORDER BY m.due_date ASC NULLS LAST, m.created_at ASC`,
    [projectId]
  );

  return rows.map((r) => ({
    id: r.id as string,
    projectId: r.project_id as string,
    title: r.title as string,
    description: (r.description as string) || null,
    dueDate: r.due_date ? new Date(r.due_date as Date).toISOString().split('T')[0] : null,
    completedAt: r.completed_at ? new Date(r.completed_at as Date).toISOString() : null,
    createdBy: r.created_by as string,
    creatorName: (r.creator_name as string) || 'Student',
    taskCount: Number(r.task_count) || 0,
    doneCount: Number(r.done_count) || 0,
    createdAt: new Date(r.created_at as Date).toISOString(),
    updatedAt: new Date(r.updated_at as Date).toISOString(),
  }));
}

export async function createMilestone(userId: string, input: CreateMilestoneInput): Promise<MilestoneDetail> {
  await assertProjectMember(input.projectId, userId);

  const row = await queryOne<{ id: string }>(
    `INSERT INTO milestones (project_id, title, description, due_date, created_by)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [input.projectId, input.title, input.description || null, input.dueDate || null, userId]
  );

  if (!row) throw createError('Failed to create milestone', 500, 'INTERNAL_ERROR');

  const milestones = await listMilestones(input.projectId);
  const created = milestones.find((m) => m.id === row.id);
  if (!created) throw createError('Milestone created but could not be retrieved', 500, 'INTERNAL_ERROR');
  logActivity(input.projectId, userId, 'milestone_created', 'milestone', row.id, { title: input.title }).catch(() => {});
  return created;
}

export async function updateMilestone(
  milestoneId: string,
  userId: string,
  input: UpdateMilestoneInput
): Promise<MilestoneDetail> {
  const existing = await queryOne<{ project_id: string }>(
    `SELECT project_id FROM milestones WHERE id = $1`,
    [milestoneId]
  );
  if (!existing) throw createError('Milestone not found', 404, 'NOT_FOUND');
  await assertProjectMember(existing.project_id, userId);

  const fields: string[] = [];
  const params: unknown[] = [];
  let idx = 1;

  if (input.title !== undefined) { fields.push(`title = $${idx++}`); params.push(input.title); }
  if (input.description !== undefined) { fields.push(`description = $${idx++}`); params.push(input.description); }
  if (input.dueDate !== undefined) { fields.push(`due_date = $${idx++}`); params.push(input.dueDate); }
  if (fields.length === 0) throw createError('No fields to update', 400, 'VALIDATION_ERROR');

  fields.push(`updated_at = NOW()`);
  params.push(milestoneId);

  await query(`UPDATE milestones SET ${fields.join(', ')} WHERE id = $${idx}`, params);

  const milestones = await listMilestones(existing.project_id);
  const updated = milestones.find((m) => m.id === milestoneId);
  if (!updated) throw createError('Milestone updated but could not be retrieved', 500, 'INTERNAL_ERROR');
  return updated;
}

export async function completeMilestone(milestoneId: string, userId: string): Promise<MilestoneDetail> {
  const existing = await queryOne<{ project_id: string }>(
    `SELECT project_id FROM milestones WHERE id = $1`,
    [milestoneId]
  );
  if (!existing) throw createError('Milestone not found', 404, 'NOT_FOUND');
  await assertProjectMember(existing.project_id, userId);

  await query(
    `UPDATE milestones SET completed_at = NOW(), updated_at = NOW() WHERE id = $1`,
    [milestoneId]
  );

  const milestones = await listMilestones(existing.project_id);
  const updated = milestones.find((m) => m.id === milestoneId);
  if (!updated) throw createError('Milestone not found after update', 500, 'INTERNAL_ERROR');
  logActivity(existing.project_id, userId, 'milestone_completed', 'milestone', milestoneId, { title: updated.title }).catch(() => {});
  return updated;
}

export async function deleteMilestone(milestoneId: string, userId: string): Promise<void> {
  const existing = await queryOne<{ project_id: string }>(
    `SELECT project_id FROM milestones WHERE id = $1`,
    [milestoneId]
  );
  if (!existing) throw createError('Milestone not found', 404, 'NOT_FOUND');
  await assertProjectOwner(existing.project_id, userId);

  await query(`UPDATE tasks SET milestone_id = NULL WHERE milestone_id = $1`, [milestoneId]);
  await query(`DELETE FROM milestones WHERE id = $1`, [milestoneId]);
}

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------
export async function listTasks(input: ListTasksInput): Promise<TaskDetail[]> {
  const conditions: string[] = ['t.project_id = $1'];
  const params: unknown[] = [input.projectId];
  let idx = 2;

  if (input.milestoneId) {
    conditions.push(`t.milestone_id = $${idx++}`);
    params.push(input.milestoneId);
  }
  if (input.status) {
    conditions.push(`t.status = $${idx++}`);
    params.push(input.status);
  }

  params.push(input.limit);
  params.push((input.page - 1) * input.limit);

  const rows = await query<Record<string, unknown>>(
    `SELECT
       t.*,
       m.title AS milestone_title,
       sp.full_name AS creator_name,
       sp.username AS creator_username
     FROM tasks t
     LEFT JOIN milestones m ON m.id = t.milestone_id
     LEFT JOIN student_profiles sp ON sp.user_id = t.created_by
     WHERE ${conditions.join(' AND ')}
     ORDER BY
       CASE t.priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
       t.due_date ASC NULLS LAST,
       t.created_at DESC
     LIMIT $${idx++} OFFSET $${idx}`,
    params
  );

  const tasks: TaskDetail[] = [];
  for (const row of rows) {
    const assignees = await getTaskAssignees(row.id as string);
    if (input.assigneeId && !assignees.some((a) => a.userId === input.assigneeId)) continue;
    tasks.push(mapTaskRow(row, assignees));
  }

  return tasks;
}

export async function getTaskById(taskId: string): Promise<TaskDetail> {
  const row = await queryOne<Record<string, unknown>>(
    `SELECT
       t.*,
       m.title AS milestone_title,
       sp.full_name AS creator_name,
       sp.username AS creator_username
     FROM tasks t
     LEFT JOIN milestones m ON m.id = t.milestone_id
     LEFT JOIN student_profiles sp ON sp.user_id = t.created_by
     WHERE t.id = $1`,
    [taskId]
  );
  if (!row) throw createError('Task not found', 404, 'NOT_FOUND');
  const assignees = await getTaskAssignees(taskId);
  return mapTaskRow(row, assignees);
}

export async function createTask(userId: string, input: CreateTaskInput): Promise<TaskDetail> {
  await assertProjectMember(input.projectId, userId);

  const taskId = await withTransaction(async (client) => {
    const res = await client.query<{ id: string }>(
      `INSERT INTO tasks (project_id, milestone_id, title, description, status, priority, due_date, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        input.projectId,
        input.milestoneId || null,
        input.title,
        input.description || null,
        input.status,
        input.priority,
        input.dueDate || null,
        userId,
      ]
    );
    const id = res.rows[0].id;

    for (const assigneeId of input.assigneeIds) {
      await client.query(
        `INSERT INTO task_assignments (task_id, user_id, assigned_by) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
        [id, assigneeId, userId]
      );
    }

    return id;
  });

  const task = await getTaskById(taskId);
  logActivity(task.projectId, userId, 'task_created', 'task', taskId, { title: task.title, status: task.status }).catch(() => {});
  return task;
}

export async function updateTask(taskId: string, userId: string, input: UpdateTaskInput): Promise<TaskDetail> {
  const existing = await queryOne<{ project_id: string; completed_at: Date | null }>(
    `SELECT project_id, completed_at FROM tasks WHERE id = $1`,
    [taskId]
  );
  if (!existing) throw createError('Task not found', 404, 'NOT_FOUND');
  await assertProjectMember(existing.project_id, userId);

  const fields: string[] = [];
  const params: unknown[] = [];
  let idx = 1;

  if (input.title !== undefined) { fields.push(`title = $${idx++}`); params.push(input.title); }
  if (input.description !== undefined) { fields.push(`description = $${idx++}`); params.push(input.description); }
  if (input.status !== undefined) {
    fields.push(`status = $${idx++}`);
    params.push(input.status);
    if (input.status === 'done' && !existing.completed_at) {
      fields.push(`completed_at = NOW()`);
    } else if (input.status !== 'done') {
      fields.push(`completed_at = NULL`);
    }
  }
  if (input.priority !== undefined) { fields.push(`priority = $${idx++}`); params.push(input.priority); }
  if (input.milestoneId !== undefined) { fields.push(`milestone_id = $${idx++}`); params.push(input.milestoneId); }
  if (input.dueDate !== undefined) { fields.push(`due_date = $${idx++}`); params.push(input.dueDate); }

  if (fields.length === 0) throw createError('No fields to update', 400, 'VALIDATION_ERROR');

  fields.push(`updated_at = NOW()`);
  params.push(taskId);

  await query(`UPDATE tasks SET ${fields.join(', ')} WHERE id = $${idx}`, params);

  const updated = await getTaskById(taskId);
  if (input.status !== undefined) {
    logActivity(updated.projectId, userId, 'task_status_changed', 'task', taskId, { title: updated.title, status: input.status }).catch(() => {});
  }
  return updated;
}

export async function deleteTask(taskId: string, userId: string): Promise<void> {
  const existing = await queryOne<{ project_id: string; created_by: string }>(
    `SELECT project_id, created_by FROM tasks WHERE id = $1`,
    [taskId]
  );
  if (!existing) throw createError('Task not found', 404, 'NOT_FOUND');

  const isOwner = await queryOne<{ id: string }>(
    `SELECT id FROM projects WHERE id = $1 AND created_by = $2`,
    [existing.project_id, userId]
  );
  const isCreator = existing.created_by === userId;
  if (!isOwner && !isCreator) {
    throw createError('Only the task creator or project owner can delete this task', 403, 'FORBIDDEN');
  }

  await query(`DELETE FROM task_assignments WHERE task_id = $1`, [taskId]);
  await query(`DELETE FROM tasks WHERE id = $1`, [taskId]);
}

export async function assignTask(taskId: string, assigneeId: string, assignedBy: string): Promise<TaskDetail> {
  const existing = await queryOne<{ project_id: string }>(
    `SELECT project_id FROM tasks WHERE id = $1`,
    [taskId]
  );
  if (!existing) throw createError('Task not found', 404, 'NOT_FOUND');
  await assertProjectMember(existing.project_id, assignedBy);

  const memberCheck = await queryOne<{ id: string }>(
    `SELECT id FROM project_members WHERE project_id = $1 AND user_id = $2 AND left_at IS NULL
     UNION
     SELECT id FROM projects WHERE id = $1 AND created_by = $2
     LIMIT 1`,
    [existing.project_id, assigneeId]
  );
  if (!memberCheck) throw createError('Assignee is not a member of this project', 400, 'VALIDATION_ERROR');

  await query(
    `INSERT INTO task_assignments (task_id, user_id, assigned_by) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
    [taskId, assigneeId, assignedBy]
  );

  return getTaskById(taskId);
}

export async function unassignTask(taskId: string, userId: string, requesterId: string): Promise<TaskDetail> {
  const existing = await queryOne<{ project_id: string }>(
    `SELECT project_id FROM tasks WHERE id = $1`,
    [taskId]
  );
  if (!existing) throw createError('Task not found', 404, 'NOT_FOUND');
  await assertProjectMember(existing.project_id, requesterId);

  await query(`DELETE FROM task_assignments WHERE task_id = $1 AND user_id = $2`, [taskId, userId]);

  return getTaskById(taskId);
}

// ---------------------------------------------------------------------------
// Project Member Management
// ---------------------------------------------------------------------------
export async function updateProjectMember(
  projectId: string,
  memberId: string,
  ownerId: string,
  input: { role?: string; contribution?: string }
): Promise<void> {
  await assertProjectOwner(projectId, ownerId);

  const existing = await queryOne<{ id: string }>(
    `SELECT id FROM project_members WHERE project_id = $1 AND user_id = $2`,
    [projectId, memberId]
  );
  if (!existing) throw createError('Member not found in this project', 404, 'NOT_FOUND');

  const fields: string[] = [];
  const params: unknown[] = [];
  let idx = 1;

  if (input.role !== undefined) { fields.push(`role = $${idx++}`); params.push(input.role); }
  if (input.contribution !== undefined) { fields.push(`contribution = $${idx++}`); params.push(input.contribution); }
  if (fields.length === 0) return;

  params.push(projectId, memberId);
  await query(
    `UPDATE project_members SET ${fields.join(', ')} WHERE project_id = $${idx++} AND user_id = $${idx}`,
    params
  );
}

export async function removeProjectMember(projectId: string, memberId: string, ownerId: string): Promise<void> {
  await assertProjectOwner(projectId, ownerId);

  if (memberId === ownerId) {
    throw createError('Project owner cannot remove themselves', 400, 'VALIDATION_ERROR');
  }

  const existing = await queryOne<{ id: string }>(
    `SELECT id FROM project_members WHERE project_id = $1 AND user_id = $2`,
    [projectId, memberId]
  );
  if (!existing) throw createError('Member not found in this project', 404, 'NOT_FOUND');

  await query(
    `DELETE FROM task_assignments
     WHERE user_id = $1 AND task_id IN (SELECT id FROM tasks WHERE project_id = $2)`,
    [memberId, projectId]
  );

  await query(
    `UPDATE project_members SET left_at = NOW() WHERE project_id = $1 AND user_id = $2`,
    [projectId, memberId]
  );
  logActivity(projectId, ownerId, 'member_removed', 'user', memberId, {}).catch(() => {});
}
