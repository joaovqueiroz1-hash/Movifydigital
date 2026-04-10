"use client";

import { useState, useCallback } from "react";
import { clsx } from "clsx";
import { DndContext, DragOverlay, closestCenter, PointerSensor, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import { getStatusLabel, getTypeIcon, getPriorityLabel, formatDate } from "@/lib/utils/formatters";
import type { TaskStatus, TaskType, TaskPriority } from "@/types/database";

const COLUMNS: { id: TaskStatus; label: string }[] = [
  { id: "briefing", label: "Briefing" },
  { id: "todo", label: "A fazer" },
  { id: "in_progress", label: "Em andamento" },
  { id: "internal_review", label: "Revisão interna" },
  { id: "awaiting_client", label: "Aguardando cliente" },
  { id: "approved", label: "Aprovado" },
];

interface KanbanTask {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  type: TaskType;
  due_date: string | null;
  client?: { name: string; brand_colors: string[] };
  assigned_profile?: { name: string } | null;
  assets?: { id: string }[];
}

interface KanbanProps {
  tasks: KanbanTask[];
  onTaskClick?: (task: KanbanTask) => void;
}

export function Kanban({ tasks: initialTasks, onTaskClick }: KanbanProps) {
  const [tasks, setTasks] = useState(initialTasks);
  const [activeTask, setActiveTask] = useState<KanbanTask | null>(null);
  const today = new Date().toISOString().split("T")[0];

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const tasksByColumn = COLUMNS.reduce(
    (acc, col) => {
      acc[col.id] = tasks.filter((t) => t.status === col.id);
      return acc;
    },
    {} as Record<TaskStatus, KanbanTask[]>
  );

  function handleDragStart(event: DragStartEvent) {
    const task = tasks.find((t) => t.id === event.active.id);
    if (task) setActiveTask(task);
  }

  async function handleDragEnd(event: DragEndEvent) {
    setActiveTask(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const overId = String(over.id);
    // Check if dropped over a column header
    const targetCol = COLUMNS.find((c) => c.id === overId);
    if (!targetCol) return;

    const task = tasks.find((t) => t.id === active.id);
    if (!task || task.status === targetCol.id) return;

    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: targetCol.id } : t))
    );

    const supabase = createClient();
    await supabase
      .from("tasks")
      .update({ status: targetCol.id })
      .eq("id", task.id);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 overflow-x-auto pb-4 h-full">
        {COLUMNS.map((col) => (
          <KanbanColumn
            key={col.id}
            column={col}
            tasks={tasksByColumn[col.id]}
            today={today}
            onTaskClick={onTaskClick}
          />
        ))}
      </div>
      <DragOverlay>
        {activeTask && (
          <TaskCard task={activeTask} today={today} isDragging />
        )}
      </DragOverlay>
    </DndContext>
  );
}

function KanbanColumn({
  column,
  tasks,
  today,
  onTaskClick,
}: {
  column: { id: TaskStatus; label: string };
  tasks: KanbanTask[];
  today: string;
  onTaskClick?: (task: KanbanTask) => void;
}) {
  return (
    <div
      id={column.id}
      className="flex flex-col shrink-0 w-72 bg-movify-light rounded-xl border border-movify-border"
    >
      <div className="px-3 py-3 flex items-center justify-between border-b border-movify-border">
        <span className="text-sm font-semibold text-movify-dark">{column.label}</span>
        <span className="text-xs bg-movify-cream text-movify-muted px-2 py-0.5 rounded-full font-medium">
          {tasks.length}
        </span>
      </div>
      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div className="flex-1 overflow-y-auto p-2 space-y-2 min-h-[120px]">
          {tasks.map((task) => (
            <SortableTaskCard
              key={task.id}
              task={task}
              today={today}
              onClick={() => onTaskClick?.(task)}
            />
          ))}
        </div>
      </SortableContext>
    </div>
  );
}

function SortableTaskCard({
  task,
  today,
  onClick,
}: {
  task: KanbanTask;
  today: string;
  onClick?: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <TaskCard task={task} today={today} isDragging={isDragging} onClick={onClick} />
    </div>
  );
}

function TaskCard({
  task,
  today,
  isDragging,
  onClick,
}: {
  task: KanbanTask;
  today: string;
  isDragging?: boolean;
  onClick?: () => void;
}) {
  const accentColor = task.client?.brand_colors?.[0] ?? "#1C1917";
  const isOverdue = task.due_date && task.due_date < today;

  const priorityColor =
    task.priority === "urgent" ? "#EF4444" :
    task.priority === "high" ? "#F97316" :
    task.priority === "medium" ? "#3B82F6" :
    "#9CA3AF";

  return (
    <div
      onClick={onClick}
      className={clsx(
        "bg-movify-white rounded-lg border border-movify-border p-3 cursor-pointer",
        "hover:border-movify-muted hover:shadow-sm transition-all",
        "border-l-4",
        isDragging && "opacity-50 shadow-lg"
      )}
      style={{ borderLeftColor: accentColor }}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="text-sm font-medium text-movify-dark leading-tight line-clamp-2">
          {task.title}
        </p>
        <span className="text-sm shrink-0">{getTypeIcon(task.type)}</span>
      </div>

      {task.client?.name && (
        <p className="text-xs text-movify-muted mb-2 truncate">{task.client.name}</p>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: priorityColor }} />
          <span className="text-xs text-movify-muted">{getPriorityLabel(task.priority)}</span>
        </div>

        <div className="flex items-center gap-2">
          {task.assets && task.assets.length > 0 && (
            <span className="text-xs text-movify-muted">📎 {task.assets.length}</span>
          )}
          {task.due_date && (
            <span className={clsx("text-xs font-medium", isOverdue ? "text-red-500" : "text-movify-muted")}>
              {isOverdue ? "⚠ " : ""}{formatDate(task.due_date)}
            </span>
          )}
        </div>
      </div>

      {task.assigned_profile?.name && (
        <div className="mt-2 flex items-center gap-1.5">
          <div className="w-5 h-5 rounded-full bg-movify-cream flex items-center justify-center text-xs font-semibold text-movify-dark">
            {task.assigned_profile.name[0]}
          </div>
          <span className="text-xs text-movify-muted truncate">{task.assigned_profile.name}</span>
        </div>
      )}
    </div>
  );
}
