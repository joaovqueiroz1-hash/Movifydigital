import { createClient } from "@/lib/supabase/server";
import { CalendarGrid } from "@/components/shared/CalendarGrid";

export default async function AdminCalendarPage() {
  const supabase = await createClient();

  const { data: tasks } = await supabase
    .from("tasks")
    .select(`
      id, title, status, type, publish_date,
      client:clients(name, brand_colors)
    `)
    .not("publish_date", "is", null)
    .order("publish_date");

  return (
    <div className="flex flex-col h-full">
      <CalendarGrid tasks={(tasks ?? []) as any} />
    </div>
  );
}
