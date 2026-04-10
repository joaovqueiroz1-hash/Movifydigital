import { createClient } from "@/lib/supabase/server";
import { Kanban } from "@/components/shared/Kanban";
import { TasksHeader } from "./TasksHeader";

export default async function TasksPage() {
  const supabase = await createClient();

  const { data: clients } = await supabase
    .from("clients")
    .select("id, name")
    .order("name");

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
      <TasksHeader 
        taskCount={tasks?.length ?? 0} 
        clients={clients ?? []} 
      />

      <div className="flex-1 overflow-hidden p-6">
        <Kanban tasks={(tasks ?? []) as any} />
      </div>
    </div>
  );
}
