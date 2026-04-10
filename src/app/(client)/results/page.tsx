import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils/formatters";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from "recharts";

export default async function ClientResultsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: clientRecord } = await supabase
    .from("clients")
    .select("id, name")
    .eq("client_user_id", user.id)
    .single();

  if (!clientRecord) {
    return (
      <div className="p-6 text-center text-movify-muted">
        Conta não vinculada a um cliente.
      </div>
    );
  }

  const { data: rows } = await supabase
    .from("metric_rows")
    .select("date, impressions, reach, clicks, conversions, spend, roas")
    .eq("client_id", clientRecord.id)
    .order("date");

  if (!rows?.length) {
    return (
      <div className="p-6 text-center">
        <div className="text-5xl mb-4">📊</div>
        <p className="text-movify-muted">Nenhum resultado disponível ainda.</p>
      </div>
    );
  }

  const totalImpressions = rows.reduce((s, r) => s + (r.impressions ?? 0), 0);
  const totalClicks = rows.reduce((s, r) => s + (r.clicks ?? 0), 0);
  const totalConversions = rows.reduce((s, r) => s + (r.conversions ?? 0), 0);
  const avgRoas = rows.reduce((s, r) => s + Number(r.roas ?? 0), 0) / rows.length;

  // Chart data by date
  const byDate: Record<string, { date: string; clicks: number; conversions: number }> = {};
  rows.forEach((r) => {
    const d = r.date?.split("T")[0] ?? "";
    if (!byDate[d]) byDate[d] = { date: d, clicks: 0, conversions: 0 };
    byDate[d].clicks += r.clicks ?? 0;
    byDate[d].conversions += r.conversions ?? 0;
  });
  const chartData = Object.values(byDate);

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-xl font-semibold text-movify-dark px-2">Seus resultados</h1>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: "Impressões", value: totalImpressions.toLocaleString("pt-BR"), icon: "👁" },
          { label: "Cliques", value: totalClicks.toLocaleString("pt-BR"), icon: "🖱" },
          { label: "Conversões", value: totalConversions.toLocaleString("pt-BR"), icon: "✅" },
          { label: "ROAS médio", value: `${avgRoas.toFixed(2)}x`, icon: "📈" },
        ].map((kpi) => (
          <Card key={kpi.label} className="p-4">
            <p className="text-xl mb-1">{kpi.icon}</p>
            <p className="text-lg font-bold text-movify-dark">{kpi.value}</p>
            <p className="text-xs text-movify-muted">{kpi.label}</p>
          </Card>
        ))}
      </div>

      {/* Chart */}
      <Card className="p-4">
        <p className="text-sm font-semibold text-movify-dark mb-3">Evolução de cliques</p>
        <ResponsiveContainer width="100%" height={160}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5DED8" />
            <XAxis dataKey="date" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip />
            <Line type="monotone" dataKey="clicks" name="Cliques" stroke="#1C1917" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}
