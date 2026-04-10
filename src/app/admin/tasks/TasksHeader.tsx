"use client";

import { useState } from "react";
import { TaskFormDialog } from "@/components/admin/TaskFormDialog";

export function TasksHeader({
  taskCount,
  clients,
}: {
  taskCount: number;
  clients: { id: string; name: string }[];
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <div className="px-6 py-4 border-b border-movify-border bg-movify-white flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-movify-dark">Tarefas</h1>
          <p className="text-sm text-movify-muted">{taskCount} tarefas</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 h-9 px-3 rounded-lg bg-movify-dark text-movify-white text-sm font-medium hover:bg-movify-charcoal transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Nova tarefa
        </button>
      </div>

      <TaskFormDialog
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        clients={clients}
      />
    </>
  );
}
