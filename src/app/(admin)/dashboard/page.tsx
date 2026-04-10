import { createClient } from "@/lib/supabase/server";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { formatCurrency, formatDate, getPriorityLabel, getStatusLabel } from "@/lib/utils/formatters";

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  const today = new Date().toISOString().split("T")[0];
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0];

  const [
    { count: activeClients },
    { data: revenue },
    { count: overdueTasks },
    { count: pendingApprovals },
    { data: urgentTasks },
    { data: alerts },
    { data: weekTasks },
  ] = await Promise.all([
    supabase.from("clients").select("*", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("clients").select("contract_value").eq("status", "active"),
    supabase
      .from("tasks")
      .select("*", { count: "exact", head: true })
      .lt("due_date", today)
      .not("status", "in", '("approved","scheduled","published")'),
    supabase
      .from("approvals")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase
      .from("tasks")
      .select("id, title, priority, due_date, status, client:clients(name, brand_colors)")
      .not("status", "in", '("approved","scheduled","published","briefing")')
      .order("priority", { ascending: true })
      .order("due_date", { ascending: true })
      .limit(5),
    supabase
      .from("clients")
      .select("id, name, contract_end, status")
      .eq("status", "active")
      .gte("contract_end", today)
      .lte("contract_end", new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]),
    supabase
      .from("tasks")
      .select("id, title, publish_date, status, client:clients(name, brand_colors)")
      .in("status", ["scheduled", "published"])
      .gte("publish_date", new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString().split("T")[0])
      .lte("publish_date", new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0])
      .order("publish_date"),
  ]);

  const monthlyRevenue =
    revenue?.reduce((sum, c) => sum + (c.contract_value ?? 0), 0) ?? 0;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-movify-dark">Dashboard</h1>
        <p className="text-sm text-movify-muted mt-0.5">Visão geral da agência</p>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Clientes ativos"
          value={String(activeClients ?? 0)}
          icon="🏢"
          href="/admin/clients"
        />
        <MetricCard
          label="Receita mensal"
          value={formatCurrency(monthlyRevenue)}
          icon="💰"
          href="/admin/finance"
        />
        <MetricCard
          label="Tarefas atrasadas"
          value={String(overdueTasks ?? 0)}
          icon="⚠️"
          variant={(overdueTasks ?? 0) > 0 ? "warning" : "default"}
          href="/admin/tasks"
        />
        <MetricCard
          label="Aprovações pendentes"
          value={String(pendingApprovals ?? 0)}
          icon="⏳"
          variant={(pendingApprovals ?? 0) > 0 ? "info" : "default"}
          href="/admin/approvals"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Week calendar */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <h2 className="text-sm font-semibold text-movify-dark">Posts da semana</h2>
          </CardHeader>
          <CardContent>
            {!weekTasks?.length ? (
              <p className="text-sm text-movify-muted text-center py-6">
                Nenhum post agendado essa semana.
              </p>
            ) : (
              <div className="space-y-2">
                {weekTasks.map((task: any) => (
                  <div key={task.id} className="flex items-center gap-3 py-2 border-b border-movify-border last:border-0">
                    <div
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: task.client?.brand_colors?.[0] ?? "#1C1917" }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-movify-dark truncate">{task.title}</p>
                      <p className="text-xs text-movify-muted">{task.client?.name}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-medium text-movify-dark">
                        {formatDate(task.publish_date)}
                      </p>
                      <Badge variant={task.status === "published" ? "success" : "info"} className="mt-0.5">
                        {getStatusLabel(task.status)}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Urgent tasks */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-movify-dark">Tarefas urgentes</h2>
              <Link href="/admin/tasks" className="text-xs text-movify-muted hover:text-movify-dark">
                Ver todas →
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {!urgentTasks?.length ? (
              <p className="text-sm text-movify-muted text-center py-6">
                Tudo em dia! 🎉
              </p>
            ) : (
              <div className="space-y-3">
                {urgentTasks.map((task: any) => (
                  <div key={task.id} className="flex items-start gap-3">
                    <div
                      className="w-1 h-8 rounded-full shrink-0 mt-0.5"
                      style={{
                        backgroundColor:
                          task.priority === "urgent" ? "#EF4444" :
                          task.priority === "high" ? "#F97316" :
                          "#3B82F6"
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-movify-dark truncate">{task.title}</p>
                      <p className="text-xs text-movify-muted">{task.client?.name}</p>
                      {task.due_date && (
                        <p className={`text-xs mt-0.5 ${task.due_date < today ? "text-red-500 font-medium" : "text-movify-muted"}`}>
                          {task.due_date < today ? "Atrasada · " : ""}
                          {formatDate(task.due_date)}
                        </p>
                      )}
                    </div>
                    <Badge variant={
                      task.priority === "urgent" ? "danger" :
                      task.priority === "high" ? "warning" : "info"
                    }>
                      {getPriorityLabel(task.priority)}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Alerts */}
      {(alerts?.length ?? 0) > 0 && (
        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold text-movify-dark">⚠️ Alertas</h2>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {alerts?.map((client: any) => (
                <div key={client.id} className="flex items-center justify-between py-2 border-b border-movify-border last:border-0">
                  <div>
                    <p className="text-sm font-medium text-movify-dark">{client.name}</p>
                    <p className="text-xs text-movify-muted">
                      Contrato vence em {formatDate(client.contract_end)}
                    </p>
                  </div>
                  <Link href={`/admin/clients/${client.id}`}>
                    <Badge variant="warning">Ver cliente</Badge>
                  </Link>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function MetricCard({
  label,
  value,
  icon,
  href,
  variant = "default",
}: {
  label: string;
  value: string;
  icon: string;
  href: string;
  variant?: "default" | "warning" | "info";
}) {
  const bg =
    variant === "warning" ? "border-amber-200 bg-amber-50" :
    variant === "info" ? "border-blue-200 bg-blue-50" :
    "";

  return (
    <Link href={href}>
      <Card className={`p-5 hover:border-movify-muted transition-colors cursor-pointer ${bg}`}>
        <div className="flex items-center justify-between mb-3">
          <span className="text-xl">{icon}</span>
        </div>
        <div className="text-2xl font-bold text-movify-dark">{value}</div>
        <div className="text-xs text-movify-muted mt-1">{label}</div>
      </Card>
    </Link>
  );
}
