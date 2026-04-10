import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils/formatters";

export default async function FinancePage() {
  const supabase = await createClient();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split("T")[0];

  const [{ data: entries }, { data: clients }] = await Promise.all([
    supabase
      .from("financial_entries")
      .select("*, client:clients(name)")
      .gte("month", monthStart)
      .lte("month", monthEnd)
      .order("created_at", { ascending: false }),
    supabase
      .from("clients")
      .select("id, name, contract_value, status")
      .eq("status", "active")
      .order("name"),
  ]);

  const revenue = entries?.filter((e) => e.type === "revenue").reduce((s, e) => s + Number(e.amount), 0) ?? 0;
  const expenses = entries?.filter((e) => e.type === "expense").reduce((s, e) => s + Number(e.amount), 0) ?? 0;
  const profit = revenue - expenses;
  const activeRevenue = clients?.reduce((s, c) => s + Number(c.contract_value ?? 0), 0) ?? 0;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-movify-dark">Financeiro</h1>
        <button className="h-9 px-3 rounded-lg bg-movify-dark text-movify-white text-sm font-medium hover:bg-movify-charcoal transition-colors">
          + Novo lançamento
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5">
          <p className="text-xs text-movify-muted mb-1">Receita do mês</p>
          <p className="text-2xl font-bold text-emerald-600">{formatCurrency(activeRevenue)}</p>
          <p className="text-xs text-movify-muted mt-1">{clients?.length} clientes ativos</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-movify-muted mb-1">Custos do mês</p>
          <p className="text-2xl font-bold text-red-500">{formatCurrency(expenses)}</p>
        </Card>
        <Card className={`p-5 ${profit >= 0 ? "" : "border-red-200"}`}>
          <p className="text-xs text-movify-muted mb-1">Lucro líquido</p>
          <p className={`text-2xl font-bold ${profit >= 0 ? "text-movify-dark" : "text-red-500"}`}>
            {formatCurrency(profit)}
          </p>
          {activeRevenue > 0 && (
            <p className="text-xs text-movify-muted mt-1">
              Margem: {((profit / activeRevenue) * 100).toFixed(1)}%
            </p>
          )}
        </Card>
      </div>

      {/* Active clients billing */}
      <Card>
        <CardHeader>
          <h2 className="text-sm font-semibold text-movify-dark">Contratos ativos</h2>
        </CardHeader>
        <div className="divide-y divide-movify-border">
          {clients?.map((client) => (
            <div key={client.id} className="flex items-center justify-between px-5 py-3">
              <p className="text-sm font-medium text-movify-dark">{client.name}</p>
              <div className="flex items-center gap-3">
                <p className="text-sm font-semibold text-movify-dark">{formatCurrency(client.contract_value ?? 0)}</p>
                <Badge variant="success">Ativo</Badge>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Manual entries */}
      <Card>
        <CardHeader>
          <h2 className="text-sm font-semibold text-movify-dark">Lançamentos manuais</h2>
        </CardHeader>
        <CardContent>
          {!entries?.length ? (
            <p className="text-sm text-movify-muted text-center py-6">Nenhum lançamento este mês.</p>
          ) : (
            <div className="space-y-2">
              {entries.map((e: any) => (
                <div key={e.id} className="flex items-center justify-between py-2 border-b border-movify-border last:border-0">
                  <div>
                    <p className="text-sm font-medium text-movify-dark">{e.description ?? "Sem descrição"}</p>
                    {e.client?.name && <p className="text-xs text-movify-muted">{e.client.name}</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-sm font-semibold ${e.type === "revenue" ? "text-emerald-600" : "text-red-500"}`}>
                      {e.type === "revenue" ? "+" : "-"}{formatCurrency(Number(e.amount))}
                    </span>
                    <Badge variant={e.is_paid ? "success" : "warning"}>
                      {e.is_paid ? "Pago" : "Pendente"}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
