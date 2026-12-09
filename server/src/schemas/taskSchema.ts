import { z } from 'zod';

export const TASK_STATUSES = ['todo', 'doing', 'done'] as const;
export const TASK_PRIORITIES = ['low', 'medium', 'high'] as const;

const NO_CONTROL_OR_BIDI_REGEX = /^[^\p{Cc}\u202A-\u202E\u2066-\u2069]*$/u;

export const statusSchema = z.enum(TASK_STATUSES, {
  errorMap: () => ({ message: 'Status must be todo, doing, or done' }),
});

export const prioritySchema = z.enum(TASK_PRIORITIES, {
  errorMap: () => ({ message: 'Priority must be low, medium, or high' }),
});

export const ownerIdHeaderSchema = z
  .string()
  .trim()
  .max(64, 'Invalid X-User-Id header')
  .regex(/^[A-Za-z0-9_@.-]*$/, 'Invalid X-User-Id header')
  .transform((val) => (val.length === 0 ? null : val));

const titleSchema = z
  .string({ required_error: 'Title is required' })
  .trim()
  .min(1, 'Title is required')
  .max(80, 'Title must be at most 80 characters')
  .regex(NO_CONTROL_OR_BIDI_REGEX, 'Title contains invalid control characters');

const assigneeSchema = z
  .string()
  .trim()
  .max(40, 'Assignee must be at most 40 characters')
  .regex(NO_CONTROL_OR_BIDI_REGEX, 'Assignee contains invalid control characters')
  .transform((val) => (val.length === 0 ? null : val));

export const createTaskSchema = z
  .object({
    title: titleSchema,
    status: statusSchema.optional().default('todo'),
    priority: prioritySchema.optional().default('medium'),
    assignee: assigneeSchema.nullable().optional().default(null),
  })
  .strict('Unexpected fields are not allowed');

export const updateTaskSchema = z
  .object({
    title: titleSchema.optional(),
    status: statusSchema.optional(),
    priority: prioritySchema.optional(),
    assignee: assigneeSchema.nullable().optional(),
  })
  .strict('Unexpected fields are not allowed')
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export const listTasksQuerySchema = z
  .object({
    q: z
      .string({ invalid_type_error: 'Invalid search query' })
      .trim()
      .max(80, 'Search query must be at most 80 characters')
      .regex(NO_CONTROL_OR_BIDI_REGEX, 'Search query contains invalid control characters')
      .transform((val) => (val.length === 0 ? undefined : val))
      .optional(),
    assignee: z
      .string({ invalid_type_error: 'Invalid assignee filter' })
      .trim()
      .max(40, 'Assignee filter must be at most 40 characters')
      .regex(NO_CONTROL_OR_BIDI_REGEX, 'Assignee filter contains invalid control characters')
      .transform((val) => (val.length === 0 ? undefined : val))
      .optional(),
    priority: z
      .string({ invalid_type_error: 'Invalid priority filter' })
      .trim()
      .transform((val) => (val.length === 0 ? undefined : val))
      .pipe(prioritySchema.optional())
      .optional(),
  })
  .strict('Unexpected query parameter');
