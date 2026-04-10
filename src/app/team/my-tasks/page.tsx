import { createClient } from "@/lib/supabase/server";
import { Kanban } from "@/components/shared/Kanban";

export default async function MyTasksPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: tasks } = await supabase
    .from("tasks")
    .select(`
      id, title, status, priority, type, due_date, publish_date, position,
      client:clients(name, brand_colors),
      assigned_profile:profiles!assigned_to(name),
      assets(id)
    `)
    .eq("assigned_to", user!.id)
    .order("position")
    .order("created_at");

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-movify-border bg-movify-white">
        <h1 className="text-xl font-semibold text-movify-dark">Minhas Tarefas</h1>
        <p className="text-sm text-movify-muted">{tasks?.length ?? 0} tarefas atribuídas a você</p>
      </div>
      <div className="flex-1 overflow-hidden p-6">
        <Kanban tasks={(tasks ?? []) as any} />
      </div>
    </div>
  );
}
