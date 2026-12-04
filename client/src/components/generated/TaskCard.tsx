import { PRIORITIES, PRIORITY_LABELS, type Task, type TaskPriority } from '../../types';

export interface TaskCardProps {
  task: Task;
  canMoveLeft: boolean;
  canMoveRight: boolean;
  isEditing: boolean;
  editTitle: string;
  editAssignee: string;
  editPriority: TaskPriority;
  editError: string | null;
  maxTitleLength: number;
  maxAssigneeLength: number;
  onEditTitleChange: (value: string) => void;
  onEditAssigneeChange: (value: string) => void;
  onEditPriorityChange: (value: TaskPriority) => void;
  onStartEdit: () => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onDelete: () => void;
}

function getInitials(name: string | null): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

const PRIORITY_BORDER: Record<TaskPriority, string> = {
  high: 'border-l-danger',
  medium: 'border-l-accent-dot',
  low: 'border-l-primary',
};

const PRIORITY_BADGE: Record<TaskPriority, string> = {
  high: 'bg-danger-soft text-danger border-danger-border',
  medium: 'bg-accent-soft text-accent border-accent-border',
  low: 'bg-primary-soft text-primary border-primary-border',
};

export function TaskCard({
  task,
  canMoveLeft,
  canMoveRight,
  isEditing,
  editTitle,
  editAssignee,
  editPriority,
  editError,
  maxTitleLength,
  maxAssigneeLength,
  onEditTitleChange,
  onEditAssigneeChange,
  onEditPriorityChange,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onMoveLeft,
  onMoveRight,
  onDelete,
}: TaskCardProps) {
  const titleInputId = `edit-title-${task.id}`;
  const assigneeInputId = `edit-assignee-${task.id}`;
  const prioritySelectId = `edit-priority-${task.id}`;

  return (
    <article
      className={`card rounded-lg border border-neutral-200 border-l-4 ${PRIORITY_BORDER[task.priority]} bg-surface p-3.5 shadow-xs transition-shadow hover:shadow-sm`}
    >
      {isEditing ? (
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-col gap-1">
            <label htmlFor={titleInputId} className="text-xs font-semibold text-neutral-700">
              Edit task title
            </label>
            <input
              id={titleInputId}
              type="text"
              value={editTitle}
              onChange={(e) => onEditTitleChange(e.target.value)}
              maxLength={maxTitleLength + 10}
              className="w-full rounded-md border border-neutral-300 bg-surface px-2.5 py-1.5 text-sm text-neutral-900"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor={assigneeInputId} className="text-xs font-semibold text-neutral-700">
              Edit assignee
            </label>
            <input
              id={assigneeInputId}
              type="text"
              value={editAssignee}
              onChange={(e) => onEditAssigneeChange(e.target.value)}
              placeholder="Assignee (optional)"
              maxLength={maxAssigneeLength}
              className="w-full rounded-md border border-neutral-300 bg-surface px-2.5 py-1.5 text-sm text-neutral-900"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor={prioritySelectId} className="text-xs font-semibold text-neutral-700">
              Edit priority
            </label>
            <select
              id={prioritySelectId}
              value={editPriority}
              onChange={(e) => onEditPriorityChange(e.target.value as TaskPriority)}
              className="w-full rounded-md border border-neutral-300 bg-surface px-2.5 py-1.5 text-sm text-neutral-900"
            >
              {PRIORITIES.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          {editError && (
            <p className="text-xs font-medium text-danger" role="alert">
              {editError}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onSaveEdit}
              className="cursor-pointer rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-surface hover:bg-primary-hover"
            >
              Save
            </button>
            <button
              type="button"
              onClick={onCancelEdit}
              className="cursor-pointer rounded-md border border-neutral-300 bg-surface px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-100"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="mb-2.5 flex items-start justify-between gap-2">
            <div className="min-w-0 break-words text-sm leading-snug font-semibold text-neutral-900">
              {task.title}
            </div>
            <span
              className={`priority-badge priority-${task.priority} shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold ${PRIORITY_BADGE[task.priority]}`}
            >
              {PRIORITY_LABELS[task.priority] ?? task.priority}
            </span>
          </div>

          <div className="mb-3 flex items-center gap-2 text-xs text-neutral-500">
            <span
              aria-hidden="true"
              className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-primary-border bg-primary-soft text-xs font-bold text-primary"
            >
              {getInitials(task.assignee)}
            </span>
            <span className="truncate">
              Owner:{' '}
              <span className="font-medium text-neutral-900">
                {task.assignee ?? 'Unassigned'}
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 border-t border-neutral-100 pt-2.5">
            <button
              type="button"
              disabled={!canMoveLeft}
              onClick={onMoveLeft}
              title="Move left"
              className="cursor-pointer rounded-md border border-neutral-300 bg-surface px-2.5 py-1 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ←
            </button>
            <button
              type="button"
              disabled={!canMoveRight}
              onClick={onMoveRight}
              title="Move right"
              className="cursor-pointer rounded-md border border-neutral-300 bg-surface px-2.5 py-1 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              →
            </button>
            <button
              type="button"
              onClick={onStartEdit}
              className="cursor-pointer rounded-md border border-neutral-300 bg-surface px-2.5 py-1 text-xs font-semibold text-neutral-700 hover:bg-neutral-100"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="ml-auto cursor-pointer rounded-md border border-danger-border bg-surface px-2.5 py-1 text-xs font-semibold text-danger hover:bg-danger-soft"
            >
              Delete
            </button>
          </div>
        </>
      )}
    </article>
  );
}
