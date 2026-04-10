"use client";

import { useState } from "react";
import { clsx } from "clsx";
import { getStatusColor, getTypeIcon, formatDate } from "@/lib/utils/formatters";
import type { TaskStatus, TaskType } from "@/types/database";

interface CalendarTask {
  id: string;
  title: string;
  status: TaskStatus;
  type: TaskType;
  publish_date: string | null;
  client?: { name: string; brand_colors: string[] } | null;
}

interface CalendarGridProps {
  tasks: CalendarTask[];
  onTaskClick?: (task: CalendarTask) => void;
}

const MONTHS_PT = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];
const DAYS_PT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export function CalendarGrid({ tasks, onTaskClick }: CalendarGridProps) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [view, setView] = useState<"month" | "week">("month");

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = now.toISOString().split("T")[0];

  function prevMonth() {
    if (month === 0) { setMonth(11); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  }
  function nextMonth() {
    if (month === 11) { setMonth(0); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  }

  // Map tasks to their publish dates
  const tasksByDate: Record<string, CalendarTask[]> = {};
  tasks.forEach((task) => {
    if (task.publish_date) {
      const key = task.publish_date.split("T")[0];
      if (!tasksByDate[key]) tasksByDate[key] = [];
      tasksByDate[key].push(task);
    }
  });

  const publishedCount = tasks.filter(t => t.status === "published" && t.publish_date?.startsWith(`${year}-${String(month + 1).padStart(2, "0")}`)).length;
  const totalScheduled = tasks.filter(t => t.publish_date?.startsWith(`${year}-${String(month + 1).padStart(2, "0")}`)).length;

  // Grid cells: blank leading cells + day cells
  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-movify-border bg-movify-white">
        <div className="flex items-center gap-3">
          <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-movify-cream transition-colors">
            <svg className="w-4 h-4 text-movify-gray" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
          </button>
          <h2 className="text-base font-semibold text-movify-dark min-w-[160px] text-center">
            {MONTHS_PT[month]} {year}
          </h2>
          <button onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-movify-cream transition-colors">
            <svg className="w-4 h-4 text-movify-gray" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
          </button>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-sm text-movify-muted">
            {publishedCount} publicados · {totalScheduled} agendados
          </span>
          <div className="flex rounded-lg border border-movify-border overflow-hidden">
            {(["month", "week"] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={clsx(
                  "px-3 py-1.5 text-xs font-medium transition-colors",
                  view === v ? "bg-movify-dark text-movify-white" : "text-movify-gray hover:bg-movify-cream"
                )}
              >
                {v === "month" ? "Mês" : "Semana"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-auto p-4">
        {/* Day headers */}
        <div className="grid grid-cols-7 gap-1 mb-1">
          {DAYS_PT.map((d) => (
            <div key={d} className="text-center text-xs font-medium text-movify-muted py-2">
              {d}
            </div>
          ))}
        </div>

        {/* Day cells */}
        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, idx) => {
            if (!day) return <div key={`blank-${idx}`} />;

            const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const dayTasks = tasksByDate[dateStr] ?? [];
            const isToday = dateStr === today;

            return (
              <div
                key={dateStr}
                className={clsx(
                  "min-h-[80px] rounded-lg p-1.5 border transition-colors",
                  isToday ? "border-movify-dark bg-movify-cream" : "border-movify-border hover:border-movify-muted bg-movify-white"
                )}
              >
                <div className={clsx(
                  "text-xs font-medium mb-1 w-6 h-6 flex items-center justify-center rounded-full",
                  isToday ? "bg-movify-dark text-movify-white" : "text-movify-muted"
                )}>
                  {day}
                </div>

                <div className="space-y-0.5">
                  {dayTasks.slice(0, 3).map((task) => (
                    <button
                      key={task.id}
                      onClick={() => onTaskClick?.(task)}
                      className="w-full text-left rounded px-1.5 py-0.5 text-xs truncate hover:opacity-80 transition-opacity flex items-center gap-1"
                      style={{
                        backgroundColor: (task.client?.brand_colors?.[0] ?? "#1C1917") + "20",
                        color: task.client?.brand_colors?.[0] ?? "#1C1917",
                      }}
                    >
                      <span>{getTypeIcon(task.type)}</span>
                      <span className="truncate">{task.title}</span>
                    </button>
                  ))}
                  {dayTasks.length > 3 && (
                    <p className="text-xs text-movify-muted px-1">+{dayTasks.length - 3} mais</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
