import { useCallback, useEffect, useState, type SyntheticEvent } from 'react';
import { clearDoneTasks, createTask, deleteTask, fetchTasks, updateTask } from '../api/tasks';
import { TaskCard } from '../components/generated/TaskCard';
import {
  COLUMNS,
  PRIORITIES,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from '../types';

const MAX_TITLE_LENGTH = 80;
const MAX_ASSIGNEE_LENGTH = 40;
const SEARCH_DEBOUNCE_MS = 300;
const UNASSIGNED_FILTER = '__unassigned__';

const COLUMN_DOT_CLASS: Record<TaskStatus, string> = {
  todo: 'bg-neutral-500',
  doing: 'bg-accent-dot',
  done: 'bg-primary',
};

function collectAssignees(tasks: Task[]): string[] {
  const names = new Set<string>();
  for (const task of tasks) {
    if (task.assignee) {
      names.add(task.assignee);
    }
  }
  return Array.from(names).sort((a, b) => a.localeCompare(b));
}

function matchesActiveFilters(
  task: Task,
  filters: { q: string; assignee: string; priority: TaskPriority | '' },
): boolean {
  const trimmedQ = filters.q.trim().toLowerCase();
  if (trimmedQ && !task.title.toLowerCase().includes(trimmedQ)) {
    return false;
  }
  if (filters.assignee === UNASSIGNED_FILTER) {
    if (task.assignee !== null) {
      return false;
    }
  } else if (filters.assignee && task.assignee !== filters.assignee) {
    return false;
  }
  if (filters.priority && task.priority !== filters.priority) {
    return false;
  }
  return true;
}

export function BoardPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | ''>('');
  const [knownAssignees, setKnownAssignees] = useState<string[]>([]);

  const [title, setTitle] = useState('');
  const [assignee, setAssignee] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAssignee, setEditAssignee] = useState('');
  const [editPriority, setEditPriority] = useState<TaskPriority>('medium');
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [searchQuery]);

  useEffect(() => {
    let active = true;
    fetchTasks({ q: debouncedQuery, assignee: assigneeFilter, priority: priorityFilter })
      .then((data) => {
        if (active) {
          setTasks(data);
          if (!debouncedQuery.trim() && !assigneeFilter && !priorityFilter) {
            setKnownAssignees(collectAssignees(data));
          }
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to reach the server. Please check that the API is running and try again.',
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [debouncedQuery, assigneeFilter, priorityFilter, reloadNonce]);

  const handleRetry = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  async function handleCreate(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedAssignee = assignee.trim();

    if (!trimmedTitle) {
      setFormError('Title is required');
      return;
    }
    if (trimmedTitle.length > MAX_TITLE_LENGTH) {
      setFormError(`Title must be at most ${MAX_TITLE_LENGTH} characters`);
      return;
    }
    if (trimmedAssignee.length > MAX_ASSIGNEE_LENGTH) {
      setFormError(`Assignee must be at most ${MAX_ASSIGNEE_LENGTH} characters`);
      return;
    }

    setFormError(null);
    setSubmitting(true);
    try {
      const created = await createTask({
        title: trimmedTitle,
        assignee: trimmedAssignee || null,
        priority,
      });
      if (
        matchesActiveFilters(created, {
          q: debouncedQuery,
          assignee: assigneeFilter,
          priority: priorityFilter,
        })
      ) {
        setTasks((prev) => [created, ...prev]);
      }
      if (created.assignee) {
        const createdAssignee = created.assignee;
        setKnownAssignees((prev) =>
          prev.includes(createdAssignee)
            ? prev
            : [...prev, createdAssignee].sort((a, b) => a.localeCompare(b)),
        );
      }
      setTitle('');
      setAssignee('');
      setPriority('medium');
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to create task');
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(task: Task) {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditAssignee(task.assignee ?? '');
    setEditPriority(task.priority);
    setEditError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditTitle('');
    setEditAssignee('');
    setEditPriority('medium');
    setEditError(null);
  }

  async function handleSaveEdit(id: number) {
    const trimmedTitle = editTitle.trim();
    const trimmedAssignee = editAssignee.trim();

    if (!trimmedTitle) {
      setEditError('Title is required');
      return;
    }
    if (trimmedTitle.length > MAX_TITLE_LENGTH) {
      setEditError(`Title must be at most ${MAX_TITLE_LENGTH} characters`);
      return;
    }
    if (trimmedAssignee.length > MAX_ASSIGNEE_LENGTH) {
      setEditError(`Assignee must be at most ${MAX_ASSIGNEE_LENGTH} characters`);
      return;
    }

    try {
      const updated = await updateTask(id, {
        title: trimmedTitle,
        assignee: trimmedAssignee || null,
        priority: editPriority,
      });
      setTasks((prev) =>
        matchesActiveFilters(updated, {
          q: debouncedQuery,
          assignee: assigneeFilter,
          priority: priorityFilter,
        })
          ? prev.map((t) => (t.id === id ? updated : t))
          : prev.filter((t) => t.id !== id),
      );
      if (updated.assignee) {
        const updatedAssignee = updated.assignee;
        setKnownAssignees((prev) =>
          prev.includes(updatedAssignee)
            ? prev
            : [...prev, updatedAssignee].sort((a, b) => a.localeCompare(b)),
        );
      }
      cancelEdit();
    } catch (err: unknown) {
      setEditError(err instanceof Error ? err.message : 'Failed to update task');
    }
  }

  async function handleMove(task: Task, direction: -1 | 1) {
    const currentIndex = COLUMNS.findIndex((c) => c.key === task.status);
    const nextColumn = COLUMNS[currentIndex + direction];
    if (!nextColumn) {
      return;
    }

    try {
      const updated = await updateTask(task.id, { status: nextColumn.key });
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to move task');
    }
  }

  async function handleDelete(task: Task) {
    if (!window.confirm(`Delete "${task.title}"?`)) {
      return;
    }

    try {
      await deleteTask(task.id);
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete task');
    }
  }

  async function handleClearDone() {
    try {
      await clearDoneTasks();
      setTasks((prev) => prev.filter((t) => t.status !== 'done'));
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to clear done tasks');
    }
  }

  const hasActiveFilters =
    searchQuery !== '' || assigneeFilter !== '' || priorityFilter !== '';
  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const completionPct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <a href="#kanban-board" className="tb-skip-link">
        Skip to task board
      </a>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary text-sm font-bold text-surface"
            >
              TB
            </div>
            <div>
              <h1 className="font-bold tracking-tight text-neutral-900">TeamBoard</h1>
              <p className="text-sm text-neutral-500">Lightweight Kanban board for your sprint</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2" aria-label="Board summary">
            <span className="rounded-full border border-neutral-200 bg-surface px-3 py-1 text-xs font-semibold text-neutral-700">
              Total: <strong className="text-primary">{tasks.length}</strong>
            </span>
            <span className="rounded-full border border-neutral-200 bg-surface px-3 py-1 text-xs font-semibold text-neutral-700">
              Done: <strong className="text-primary">{completionPct}%</strong>
            </span>
          </div>
        </header>

        <form
          onSubmit={handleCreate}
          noValidate
          className="mb-4 rounded-xl border border-neutral-200 bg-surface p-4 shadow-xs"
          aria-label="Create a new task"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_140px_auto] lg:items-end">
            <div className="flex flex-col gap-1">
              <label htmlFor="task-title" className="text-xs font-semibold text-neutral-700">
                Task title{' '}
                <span className="font-normal text-neutral-500">
                  ({title.trim().length}/{MAX_TITLE_LENGTH})
                </span>
              </label>
              <input
                id="task-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What needs to be done?"
                maxLength={MAX_TITLE_LENGTH + 10}
                className="w-full rounded-lg border border-neutral-300 bg-surface px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-500"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="task-assignee" className="text-xs font-semibold text-neutral-700">
                Assignee (optional)
              </label>
              <input
                id="task-assignee"
                type="text"
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                placeholder="e.g. Lan"
                maxLength={MAX_ASSIGNEE_LENGTH}
                className="w-full rounded-lg border border-neutral-300 bg-surface px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-500"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="task-priority" className="text-xs font-semibold text-neutral-700">
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full rounded-lg border border-neutral-300 bg-surface px-3 py-2 text-sm text-neutral-900"
              >
                {PRIORITIES.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full cursor-pointer rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-surface transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60 lg:w-auto"
            >
              {submitting ? 'Adding...' : 'Add Task'}
            </button>
          </div>

          {formError && (
            <p className="mt-2 text-sm font-medium text-danger" role="alert">
              {formError}
            </p>
          )}
        </form>

        <section
          aria-label="Filter tasks"
          className="mb-6 rounded-xl border border-neutral-200 bg-surface p-4 shadow-xs"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_auto] lg:items-end">
            <div className="flex flex-col gap-1">
              <label htmlFor="filter-search" className="text-xs font-semibold text-neutral-700">
                Search
              </label>
              <input
                id="filter-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks by title..."
                className="w-full rounded-lg border border-neutral-300 bg-surface px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-500"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="filter-assignee" className="text-xs font-semibold text-neutral-700">
                Assignee
              </label>
              <select
                id="filter-assignee"
                value={assigneeFilter}
                onChange={(e) => setAssigneeFilter(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 bg-surface px-3 py-2 text-sm text-neutral-900"
              >
                <option value="">All assignees</option>
                <option value={UNASSIGNED_FILTER}>Unassigned</option>
                {knownAssignees.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="filter-priority" className="text-xs font-semibold text-neutral-700">
                Priority
              </label>
              <select
                id="filter-priority"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | '')}
                className="w-full rounded-lg border border-neutral-300 bg-surface px-3 py-2 text-sm text-neutral-900"
              >
                <option value="">All priorities</option>
                {PRIORITIES.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setDebouncedQuery('');
                  setAssigneeFilter('');
                  setPriorityFilter('');
                }}
                className="w-full cursor-pointer rounded-lg border border-neutral-300 bg-surface px-3 py-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-100 lg:w-auto"
              >
                Clear filters
              </button>
            )}
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger-border bg-danger-soft px-4 py-3 text-sm text-danger"
          >
            <span className="font-medium">{error}</span>
            <button
              type="button"
              onClick={handleRetry}
              className="cursor-pointer rounded-md border border-danger-border bg-surface px-3 py-1 text-xs font-semibold text-danger hover:bg-danger-soft"
            >
              Retry
            </button>
          </div>
        )}

        <main id="kanban-board">
          {loading ? (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl border border-neutral-200 bg-surface p-8 text-center text-sm text-neutral-500"
            >
              Loading tasks...
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:items-start">
              {COLUMNS.map((col, colIndex) => {
                const colTasks = tasks.filter((t) => t.status === col.key);
                return (
                  <section
                    key={col.key}
                    aria-labelledby={`col-heading-${col.key}`}
                    className="column rounded-xl border border-neutral-200 bg-neutral-100 p-3.5"
                  >
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h2
                        id={`col-heading-${col.key}`}
                        className="flex items-center gap-2 font-bold text-neutral-900"
                      >
                        <span
                          aria-hidden="true"
                          className={`h-2.5 w-2.5 shrink-0 rounded-full ${COLUMN_DOT_CLASS[col.key]}`}
                        />
                        <span>
                          {col.label}{' '}
                          <span className="rounded-full bg-neutral-200 px-2 py-0.5 text-xs font-semibold text-neutral-700">
                            ({colTasks.length})
                          </span>
                        </span>
                      </h2>

                      {col.key === 'done' && (
                        <button
                          type="button"
                          onClick={handleClearDone}
                          disabled={colTasks.length === 0}
                          className="cursor-pointer rounded-md border border-neutral-300 bg-surface px-2.5 py-1 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          Clear Done
                        </button>
                      )}
                    </div>

                    <div className="flex flex-col gap-2.5">
                      {colTasks.length === 0 ? (
                        <p className="rounded-lg border border-dashed border-neutral-300 bg-surface px-3 py-6 text-center text-xs text-neutral-500">
                          No tasks
                        </p>
                      ) : (
                        colTasks.map((task) => (
                          <TaskCard
                            key={task.id}
                            task={task}
                            canMoveLeft={colIndex > 0}
                            canMoveRight={colIndex < COLUMNS.length - 1}
                            isEditing={editingId === task.id}
                            editTitle={editTitle}
                            editAssignee={editAssignee}
                            editPriority={editPriority}
                            editError={editError}
                            maxTitleLength={MAX_TITLE_LENGTH}
                            maxAssigneeLength={MAX_ASSIGNEE_LENGTH}
                            onEditTitleChange={setEditTitle}
                            onEditAssigneeChange={setEditAssignee}
                            onEditPriorityChange={setEditPriority}
                            onStartEdit={() => startEdit(task)}
                            onSaveEdit={() => handleSaveEdit(task.id)}
                            onCancelEdit={cancelEdit}
                            onMoveLeft={() => handleMove(task, -1)}
                            onMoveRight={() => handleMove(task, 1)}
                            onDelete={() => handleDelete(task)}
                          />
                        ))
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
