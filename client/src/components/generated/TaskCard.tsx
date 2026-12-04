import type { GeneratedTask } from './mockTasks';

interface TaskCardProps {
  task: GeneratedTask;
  canMoveLeft: boolean;
  canMoveRight: boolean;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function getInitials(name: string | null): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function TaskCard({
  task,
  canMoveLeft,
  canMoveRight,
  onMoveLeft,
  onMoveRight,
  onEdit,
  onDelete,
}: TaskCardProps) {
  const borderAccent =
    task.priority === 'high'
      ? 'border-l-[#b91c1c]'
      : task.priority === 'medium'
        ? 'border-l-[#d97706]'
        : 'border-l-[#0f766e]';

  const badgeStyle =
    task.priority === 'high'
      ? 'bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]'
      : task.priority === 'medium'
        ? 'bg-[#fffbeb] text-[#b45309] border-[#fde68a]'
        : 'bg-[#f0fdfa] text-[#0f766e] border-[#99f6e4]';

  const priorityLabel =
    task.priority === 'high' ? 'High' : task.priority === 'medium' ? 'Medium' : 'Low';

  return (
    <article
      className={`card rounded-[10px] border border-[#e5e7eb] border-l-4 ${borderAccent} bg-white p-3.5 shadow-xs`}
    >
      <div className="mb-2.5 flex items-start justify-between gap-2">
        <div className="text-[15px] leading-snug font-semibold text-[#111827]">{task.title}</div>
        <span
          className={`priority-badge priority-${task.priority} shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-bold ${badgeStyle}`}
        >
          {priorityLabel}
        </span>
      </div>
      <div className="mb-3 flex items-center gap-2 text-[13px] text-[#6b7280]">
        <span
          aria-hidden="true"
          className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#ccfbf1] text-[11px] font-bold text-[#0f766e]"
        >
          {getInitials(task.assignee)}
        </span>
        <span>
          Owner: <strong className="font-medium text-[#111827]">{task.assignee ?? 'Unassigned'}</strong>
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 border-t border-[#f3f4f6] pt-2.5">
        <button
          type="button"
          disabled={!canMoveLeft}
          onClick={onMoveLeft}
          className="rounded-md border border-[#d1d5db] bg-white px-2.5 py-1 text-xs font-semibold text-[#374151] disabled:opacity-40"
        >
          ←
        </button>
        <button
          type="button"
          disabled={!canMoveRight}
          onClick={onMoveRight}
          className="rounded-md border border-[#d1d5db] bg-white px-2.5 py-1 text-xs font-semibold text-[#374151] disabled:opacity-40"
        >
          →
        </button>
        <button
          type="button"
          onClick={onEdit}
          className="rounded-md border border-[#d1d5db] bg-white px-2.5 py-1 text-xs font-semibold text-[#374151]"
        >
          Edit
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="ml-auto rounded-md border border-[#fecaca] bg-white px-2.5 py-1 text-xs font-semibold text-[#b91c1c]"
        >
          Delete
        </button>
      </div>
    </article>
  );
}
