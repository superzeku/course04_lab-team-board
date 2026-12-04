import { useState } from 'react';
import { MOCK_TASKS, type GeneratedTask } from './mockTasks';
import { TaskCard } from './TaskCard';

export function GeneratedKanbanBoard() {
  const [tasks, setTasks] = useState<GeneratedTask[]>(MOCK_TASKS);
  const [query, setQuery] = useState('');

  const visible = tasks.filter((t) =>
    query.trim() ? t.title.toLowerCase().includes(query.trim().toLowerCase()) : true,
  );

  const columns: Array<{ key: GeneratedTask['status']; label: string }> = [
    { key: 'todo', label: 'To do' },
    { key: 'doing', label: 'Doing' },
    { key: 'done', label: 'Done' },
  ];

  return (
    <div className="mx-auto max-w-6xl p-4">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-[#111827]">TeamBoard</h1>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tasks by title..."
          className="rounded-lg border border-[#d1d5db] px-3 py-2 text-sm"
        />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {columns.map((col, idx) => {
          const items = visible.filter((t) => t.status === col.key);
          return (
            <section key={col.key} className="column rounded-xl border border-[#e5e7eb] bg-[#f3f4f6] p-3.5">
              <h2 className="mb-3 flex items-center justify-between text-base font-bold text-[#111827]">
                <span>
                  {col.label} ({items.length})
                </span>
              </h2>
              <div className="flex flex-col gap-2.5">
                {items.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    canMoveLeft={idx > 0}
                    canMoveRight={idx < columns.length - 1}
                    onMoveLeft={() => {
                      const prev = columns[idx - 1];
                      if (!prev) return;
                      setTasks((list) =>
                        list.map((t) => (t.id === task.id ? { ...t, status: prev.key } : t)),
                      );
                    }}
                    onMoveRight={() => {
                      const next = columns[idx + 1];
                      if (!next) return;
                      setTasks((list) =>
                        list.map((t) => (t.id === task.id ? { ...t, status: next.key } : t)),
                      );
                    }}
                    onEdit={() => {}}
                    onDelete={() => setTasks((list) => list.filter((t) => t.id !== task.id))}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
