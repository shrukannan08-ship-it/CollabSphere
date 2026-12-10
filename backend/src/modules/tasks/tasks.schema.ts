import { z } from 'zod';

// ---------------------------------------------------------------------------
// Milestones
// ---------------------------------------------------------------------------
export const CreateMilestoneSchema = z.object({
  projectId: z.string().uuid('Invalid project ID'),
  title: z.string().min(2, 'Title must be at least 2 characters').max(200).trim(),
  description: z.string().max(2000).trim().optional().nullable(),
  dueDate: z.string().optional().nullable(), // ISO date string "YYYY-MM-DD"
});

export const UpdateMilestoneSchema = z.object({
  title: z.string().min(2).max(200).trim().optional(),
  description: z.string().max(2000).trim().optional().nullable(),
  dueDate: z.string().optional().nullable(),
});

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------
export const CreateTaskSchema = z.object({
  projectId: z.string().uuid('Invalid project ID'),
  milestoneId: z.string().uuid().optional().nullable(),
  title: z.string().min(2, 'Title must be at least 2 characters').max(300).trim(),
  description: z.string().max(5000).trim().optional().nullable(),
  status: z.enum(['todo', 'in_progress', 'done', 'cancelled']).default('todo'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  dueDate: z.string().optional().nullable(),
  assigneeIds: z.array(z.string().uuid()).max(10).optional().default([]),
});

export const UpdateTaskSchema = z.object({
  title: z.string().min(2).max(300).trim().optional(),
  description: z.string().max(5000).trim().optional().nullable(),
  status: z.enum(['todo', 'in_progress', 'done', 'cancelled']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  milestoneId: z.string().uuid().optional().nullable(),
  dueDate: z.string().optional().nullable(),
});

export const ListTasksSchema = z.object({
  projectId: z.string().uuid(),
  milestoneId: z.string().uuid().optional(),
  status: z.enum(['todo', 'in_progress', 'done', 'cancelled']).optional(),
  assigneeId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const AssignTaskSchema = z.object({
  userId: z.string().uuid('Invalid user ID'),
});

export type CreateMilestoneInput = z.infer<typeof CreateMilestoneSchema>;
export type UpdateMilestoneInput = z.infer<typeof UpdateMilestoneSchema>;
export type CreateTaskInput = z.infer<typeof CreateTaskSchema>;
export type UpdateTaskInput = z.infer<typeof UpdateTaskSchema>;
export type ListTasksInput = z.infer<typeof ListTasksSchema>;
export type AssignTaskInput = z.infer<typeof AssignTaskSchema>;
