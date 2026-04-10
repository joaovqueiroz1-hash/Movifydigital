import { createClient } from "@/lib/supabase/server";
import { MetricsDashboard } from "@/components/admin/MetricsDashboard";

export default async function MetricsPage() {
  const supabase = await createClient();

  const [{ data: clients }, { data: imports }] = await Promise.all([
    supabase.from("clients").select("id, name").eq("status", "active").order("name"),
    supabase
      .from("metric_imports")
      .select("id, client_id, source, period_start, period_end, file_name, row_count, created_at, client:clients(name)")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  return <MetricsDashboard clients={clients ?? []} recentImports={(imports ?? []) as any} />;
}
