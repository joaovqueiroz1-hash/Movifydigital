import { createClient } from "@/lib/supabase/server";
import { Kanban } from "@/components/shared/Kanban";

export default async function TasksPage() {
  const supabase = await createClient();

  const { data: tasks } = await supabase
    .from("tasks")
    .select(`
      id, title, status, priority, type, due_date, publish_date, position,
      client:clients(name, brand_colors),
      assigned_profile:profiles!assigned_to(name),
      assets(id)
    `)
    .order("position")
    .order("created_at");

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-movify-border bg-movify-white flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-movify-dark">Tarefas</h1>
          <p className="text-sm text-movify-muted">{tasks?.length ?? 0} tarefas</p>
        </div>
        <button className="inline-flex items-center gap-2 h-9 px-3 rounded-lg bg-movify-dark text-movify-white text-sm font-medium hover:bg-movify-charcoal transition-colors">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Nova tarefa
        </button>
      </div>

      <div className="flex-1 overflow-hidden p-6">
        <Kanban tasks={(tasks ?? []) as any} />
      </div>
    </div>
  );
}
