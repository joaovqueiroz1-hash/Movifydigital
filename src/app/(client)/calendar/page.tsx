import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CalendarGrid } from "@/components/shared/CalendarGrid";

export default async function ClientCalendarPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: clientRecord } = await supabase
    .from("clients")
    .select("id, name, brand_colors")
    .eq("client_user_id", user.id)
    .single();

  if (!clientRecord) return null;

  const { data: tasks } = await supabase
    .from("tasks")
    .select("id, title, status, type, publish_date")
    .eq("client_id", clientRecord.id)
    .in("status", ["awaiting_client", "approved", "scheduled", "published"])
    .not("publish_date", "is", null)
    .order("publish_date");

  // Attach client info so CalendarGrid can color by brand
  const enriched = tasks?.map((t) => ({
    ...t,
    client: { name: clientRecord.name, brand_colors: clientRecord.brand_colors ?? [] },
  }));

  return (
    <div className="h-[calc(100vh-7rem)] flex flex-col">
      <CalendarGrid tasks={enriched ?? []} />
    </div>
  );
}
