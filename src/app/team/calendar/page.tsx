import { createClient } from "@/lib/supabase/server";
import { CalendarGrid } from "@/components/shared/CalendarGrid";

export default async function TeamCalendarPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: tasks } = await supabase
    .from("tasks")
    .select(`
      id, title, status, type, publish_date,
      client:clients(name, brand_colors)
    `)
    .eq("assigned_to", user!.id)
    .not("publish_date", "is", null)
    .order("publish_date");

  return (
    <div className="flex flex-col h-full">
      <CalendarGrid tasks={(tasks ?? []) as any} />
    </div>
  );
}
