import { Router, type Request, type Response } from 'express';
import { prisma } from '../lib/prisma.js';
import {
  createTaskSchema,
  ownerIdHeaderSchema,
  prioritySchema,
  updateTaskSchema,
} from '../schemas/taskSchema.js';

export const tasksRouter = Router();

function parseCallerOwnerId(
  req: Request,
): { ok: true; ownerId: string | null } | { ok: false; error: string } {
  const raw = req.headers['x-user-id'];
  if (raw === undefined) {
    return { ok: true, ownerId: null };
  }
  if (Array.isArray(raw)) {
    return { ok: false, error: 'Invalid X-User-Id header' };
  }
  const parsed = ownerIdHeaderSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid X-User-Id header',
    };
  }
  return { ok: true, ownerId: parsed.data };
}

function parseId(raw: string | string[] | undefined): number | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }
  return id;
}

const UNASSIGNED_FILTER = '__unassigned__';

function parseQueryString(raw: unknown): string | undefined {
  if (typeof raw !== 'string') {
    return undefined;
  }
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

tasksRouter.get('/', async (req: Request, res: Response) => {
  const q = parseQueryString(req.query.q);
  const assignee = parseQueryString(req.query.assignee);
  const priority = parseQueryString(req.query.priority);

  const whereClause: { assignee?: string | null; priority?: string } = {};
  if (assignee === UNASSIGNED_FILTER) {
    whereClause.assignee = null;
  } else if (assignee !== undefined) {
    whereClause.assignee = assignee;
  }
  if (priority !== undefined) {
    const parsedPriority = prioritySchema.safeParse(priority);
    if (!parsedPriority.success) {
      const message = parsedPriority.error.issues[0]?.message ?? 'Invalid priority filter';
      res.status(400).json({ error: message });
      return;
    }
    whereClause.priority = parsedPriority.data;
  }

  const tasks = await prisma.task.findMany({
    where: Object.keys(whereClause).length > 0 ? whereClause : undefined,
    orderBy: { createdAt: 'desc' },
  });

  if (!q) {
    res.json(tasks);
    return;
  }

  const needle = q.toLowerCase();
  res.json(tasks.filter((task) => task.title.toLowerCase().includes(needle)));
});

tasksRouter.get('/:id', async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: 'Invalid task ID' });
    return;
  }

  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) {
    res.status(404).json({ error: 'Task not found' });
    return;
  }

  res.json(task);
});

tasksRouter.post('/', async (req: Request, res: Response) => {
  const caller = parseCallerOwnerId(req);
  if (!caller.ok) {
    res.status(400).json({ error: caller.error });
    return;
  }

  const parsed = createTaskSchema.safeParse(req.body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Invalid request body';
    res.status(400).json({ error: message });
    return;
  }

  const task = await prisma.task.create({
    data: {
      ...parsed.data,
      ownerId: caller.ownerId,
    },
  });

  res.status(201).json(task);
});

tasksRouter.put('/:id', async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: 'Invalid task ID' });
    return;
  }

  const caller = parseCallerOwnerId(req);
  if (!caller.ok) {
    res.status(400).json({ error: caller.error });
    return;
  }

  const parsed = updateTaskSchema.safeParse(req.body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Invalid request body';
    res.status(400).json({ error: message });
    return;
  }

  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: 'Task not found' });
    return;
  }

  if (existing.ownerId !== null && existing.ownerId !== caller.ownerId) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  const updated = await prisma.task.update({
    where: { id },
    data: parsed.data,
  });

  res.json(updated);
});

tasksRouter.delete('/done', async (req: Request, res: Response) => {
  const caller = parseCallerOwnerId(req);
  if (!caller.ok) {
    res.status(400).json({ error: caller.error });
    return;
  }

  const ownershipFilter =
    caller.ownerId !== null
      ? { OR: [{ ownerId: caller.ownerId }, { ownerId: null }] }
      : { ownerId: null };

  const result = await prisma.task.deleteMany({
    where: {
      status: 'done',
      ...ownershipFilter,
    },
  });

  res.json({ deletedCount: result.count });
});

tasksRouter.delete('/:id', async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ error: 'Invalid task ID' });
    return;
  }

  const caller = parseCallerOwnerId(req);
  if (!caller.ok) {
    res.status(400).json({ error: caller.error });
    return;
  }

  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: 'Task not found' });
    return;
  }

  if (existing.ownerId !== null && existing.ownerId !== caller.ownerId) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  await prisma.task.delete({ where: { id } });
  res.json({ deleted: true, id });
});
