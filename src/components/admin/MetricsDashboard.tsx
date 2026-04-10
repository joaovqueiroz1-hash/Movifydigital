"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils/formatters";
import { parseMetricsFile, type ParseResult } from "@/lib/utils/parseMetaAds";
import { createClient } from "@/lib/supabase/client";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from "recharts";

interface Client { id: string; name: string; }
interface Import {
  id: string;
  client_id: string;
  source: string;
  period_start: string;
  period_end: string;
  file_name: string | null;
  row_count: number | null;
  created_at: string;
  client?: { name: string } | null;
}

interface MetricsDashboardProps {
  clients: Client[];
  recentImports: Import[];
}

export function MetricsDashboard({ clients, recentImports }: MetricsDashboardProps) {
  const [selectedClient, setSelectedClient] = useState<string>("");
  const [showImportModal, setShowImportModal] = useState(false);
  const [metrics, setMetrics] = useState<{
    impressions: number; reach: number; clicks: number;
    spend: number; conversions: number; cpc: number; roas: number;
    chartData: { date: string; spend: number; conversions: number; clicks: number }[];
    campaigns: { name: string; impressions: number; clicks: number; spend: number; conversions: number; roas: number }[];
  } | null>(null);
  const [loadingMetrics, setLoadingMetrics] = useState(false);

  async function loadMetrics(clientId: string) {
    if (!clientId) return;
    setLoadingMetrics(true);
    const supabase = createClient();

    const { data: rows } = await supabase
      .from("metric_rows")
      .select("*")
      .eq("client_id", clientId)
      .order("date");

    if (rows && rows.length > 0) {
      const impressions = rows.reduce((s, r) => s + (r.impressions ?? 0), 0);
      const reach = rows.reduce((s, r) => s + (r.reach ?? 0), 0);
      const clicks = rows.reduce((s, r) => s + (r.clicks ?? 0), 0);
      const spend = rows.reduce((s, r) => s + Number(r.spend ?? 0), 0);
      const conversions = rows.reduce((s, r) => s + (r.conversions ?? 0), 0);
      const cpc = clicks > 0 ? spend / clicks : 0;
      const roas = rows.reduce((s, r) => s + Number(r.roas ?? 0), 0) / rows.length;

      // Chart data by date
      const byDate: Record<string, { spend: number; conversions: number; clicks: number }> = {};
      rows.forEach((r) => {
        const d = r.date?.split("T")[0] ?? "unknown";
        if (!byDate[d]) byDate[d] = { spend: 0, conversions: 0, clicks: 0 };
        byDate[d].spend += Number(r.spend ?? 0);
        byDate[d].conversions += r.conversions ?? 0;
        byDate[d].clicks += r.clicks ?? 0;
      });
      const chartData = Object.entries(byDate).map(([date, v]) => ({ date, ...v }));

      // By campaign
      const byCampaign: Record<string, { name: string; impressions: number; clicks: number; spend: number; conversions: number; roas: number; count: number }> = {};
      rows.forEach((r) => {
        const n = r.campaign_name ?? "Sem nome";
        if (!byCampaign[n]) byCampaign[n] = { name: n, impressions: 0, clicks: 0, spend: 0, conversions: 0, roas: 0, count: 0 };
        byCampaign[n].impressions += r.impressions ?? 0;
        byCampaign[n].clicks += r.clicks ?? 0;
        byCampaign[n].spend += Number(r.spend ?? 0);
        byCampaign[n].conversions += r.conversions ?? 0;
        byCampaign[n].roas += Number(r.roas ?? 0);
        byCampaign[n].count++;
      });
      const campaigns = Object.values(byCampaign).map((c) => ({ ...c, roas: c.roas / c.count }));

      setMetrics({ impressions, reach, clicks, spend, conversions, cpc, roas, chartData, campaigns });
    } else {
      setMetrics(null);
    }
    setLoadingMetrics(false);
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-movify-dark">Métricas</h1>
        <Button onClick={() => setShowImportModal(true)}>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
          </svg>
          Importar planilha
        </Button>
      </div>

      {/* Client selector */}
      <div className="flex items-center gap-4">
        <select
          value={selectedClient}
          onChange={(e) => { setSelectedClient(e.target.value); loadMetrics(e.target.value); }}
          className="h-10 rounded-lg border border-movify-border bg-movify-white px-3 text-sm text-movify-dark focus:outline-none focus:ring-2 focus:ring-movify-dark"
        >
          <option value="">Selecionar cliente...</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* Recent imports */}
      {!selectedClient && (
        <Card>
          <CardHeader><h2 className="text-sm font-semibold text-movify-dark">Importações recentes</h2></CardHeader>
          <CardContent className="p-0">
            {recentImports.length === 0 ? (
              <p className="text-sm text-movify-muted text-center py-8">Nenhuma importação ainda.</p>
            ) : (
              <div className="divide-y divide-movify-border">
                {recentImports.map((imp) => (
                  <div key={imp.id} className="flex items-center gap-3 px-5 py-3">
                    <Badge variant="muted">{imp.source === "meta" ? "Meta Ads" : "Google Ads"}</Badge>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-movify-dark">{imp.client?.name}</p>
                      <p className="text-xs text-movify-muted">{imp.file_name} · {imp.row_count} linhas</p>
                    </div>
                    <p className="text-xs text-movify-muted">{formatDate(imp.period_start)} – {formatDate(imp.period_end)}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Metrics dashboard */}
      {selectedClient && (
        <>
          {loadingMetrics ? (
            <div className="text-center py-20 text-movify-muted">Carregando métricas...</div>
          ) : !metrics ? (
            <div className="text-center py-20">
              <div className="text-4xl mb-4">📊</div>
              <p className="text-movify-muted">Nenhuma métrica importada para este cliente.</p>
              <Button variant="secondary" className="mt-4" onClick={() => setShowImportModal(true)}>
                Importar agora
              </Button>
            </div>
          ) : (
            <>
              {/* KPI cards */}
              <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                {[
                  { label: "Investimento", value: formatCurrency(metrics.spend) },
                  { label: "Alcance", value: metrics.reach.toLocaleString("pt-BR") },
                  { label: "Cliques", value: metrics.clicks.toLocaleString("pt-BR") },
                  { label: "Conversões", value: metrics.conversions.toLocaleString("pt-BR") },
                  { label: "CPC médio", value: formatCurrency(metrics.cpc) },
                  { label: "ROAS", value: metrics.roas.toFixed(2) + "x" },
                ].map((kpi) => (
                  <Card key={kpi.label} className="p-4">
                    <p className="text-xs text-movify-muted mb-1">{kpi.label}</p>
                    <p className="text-xl font-bold text-movify-dark">{kpi.value}</p>
                  </Card>
                ))}
              </div>

              {/* Line chart */}
              <Card>
                <CardHeader><h2 className="text-sm font-semibold text-movify-dark">Investimento vs. Conversões</h2></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={240}>
                    <LineChart data={metrics.chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5DED8" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                      <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend />
                      <Line yAxisId="left" type="monotone" dataKey="spend" name="Investimento (R$)" stroke="#1C1917" strokeWidth={2} dot={false} />
                      <Line yAxisId="right" type="monotone" dataKey="conversions" name="Conversões" stroke="#10B981" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Campaign table */}
              <Card>
                <CardHeader><h2 className="text-sm font-semibold text-movify-dark">Por campanha</h2></CardHeader>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-movify-border">
                        {["Campanha", "Impressões", "Cliques", "Investimento", "Conversões", "ROAS"].map((h) => (
                          <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-movify-muted">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-movify-border">
                      {metrics.campaigns.map((c) => (
                        <tr key={c.name} className="hover:bg-movify-light transition-colors">
                          <td className="px-5 py-3 font-medium text-movify-dark max-w-[200px] truncate">{c.name}</td>
                          <td className="px-5 py-3 text-movify-gray">{c.impressions.toLocaleString("pt-BR")}</td>
                          <td className="px-5 py-3 text-movify-gray">{c.clicks.toLocaleString("pt-BR")}</td>
                          <td className="px-5 py-3 text-movify-gray">{formatCurrency(c.spend)}</td>
                          <td className="px-5 py-3 text-movify-gray">{c.conversions}</td>
                          <td className="px-5 py-3 text-movify-gray">{c.roas.toFixed(2)}x</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}
        </>
      )}

      {showImportModal && (
        <ImportModal
          clients={clients}
          onClose={() => setShowImportModal(false)}
          onImported={() => { setShowImportModal(false); if (selectedClient) loadMetrics(selectedClient); }}
        />
      )}
    </div>
  );
}

function ImportModal({
  clients,
  onClose,
  onImported,
}: {
  clients: Client[];
  onClose: () => void;
  onImported: () => void;
}) {
  const [clientId, setClientId] = useState("");
  const [source, setSource] = useState<"meta" | "google">("meta");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ParseResult | null>(null);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);

  async function handleFilePick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setParsing(true);
    const result = await parseMetricsFile(f, source);
    setPreview(result);
    setParsing(false);
  }

  async function handleImport() {
    if (!clientId || !file || !preview) return;
    setImporting(true);
    const supabase = createClient();

    // Upload file
    const filePath = `imports/${clientId}/${Date.now()}_${file.name}`;
    const { data: uploadData } = await supabase.storage.from("imports").upload(filePath, file);

    // Create import record
    const { data: importRecord } = await supabase
      .from("metric_imports")
      .insert({
        client_id: clientId,
        imported_by: (await supabase.auth.getUser()).data.user!.id,
        source,
        period_start: preview.summary.dateRange?.start ?? new Date().toISOString().split("T")[0],
        period_end: preview.summary.dateRange?.end ?? new Date().toISOString().split("T")[0],
        raw_file_url: uploadData?.path,
        file_name: file.name,
        row_count: preview.summary.rowCount,
      })
      .select("id")
      .single();

    if (importRecord) {
      // Insert rows in batches of 500
      const rows = preview.rows.map((r) => ({ ...r, import_id: importRecord.id, client_id: clientId }));
      for (let i = 0; i < rows.length; i += 500) {
        await supabase.from("metric_rows").insert(rows.slice(i, i + 500));
      }
    }

    setImporting(false);
    onImported();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="bg-movify-white rounded-2xl p-6 w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-semibold text-movify-dark mb-4">Importar planilha</h3>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-movify-dark block mb-1.5">Cliente</label>
            <select
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className="w-full h-10 rounded-lg border border-movify-border bg-movify-white px-3 text-sm"
            >
              <option value="">Selecionar...</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          <div>
            <label className="text-sm font-medium text-movify-dark block mb-1.5">Fonte</label>
            <div className="flex gap-2">
              {(["meta", "google"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setSource(s)}
                  className={`flex-1 h-10 rounded-lg border text-sm font-medium transition-colors ${source === s ? "bg-movify-dark text-movify-white border-movify-dark" : "border-movify-border text-movify-gray hover:bg-movify-cream"}`}
                >
                  {s === "meta" ? "Meta Ads" : "Google Ads"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-movify-dark block mb-1.5">Arquivo (.csv ou .xlsx)</label>
            <label className="flex flex-col items-center justify-center w-full h-24 rounded-xl border-2 border-dashed border-movify-border cursor-pointer hover:border-movify-muted hover:bg-movify-light transition-colors">
              <svg className="w-6 h-6 text-movify-muted mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
              </svg>
              <span className="text-xs text-movify-muted">{file ? file.name : "Clique ou arraste o arquivo"}</span>
              <input type="file" accept=".csv,.xlsx,.xls" onChange={handleFilePick} className="hidden" />
            </label>
          </div>

          {parsing && <p className="text-sm text-movify-muted">Analisando arquivo...</p>}

          {preview && (
            <div className="rounded-xl bg-movify-light border border-movify-border p-4 text-sm space-y-1">
              <p className="font-medium text-movify-dark">Preview</p>
              <p className="text-movify-gray">📊 {preview.summary.rowCount} linhas · {preview.summary.campaigns} campanhas</p>
              {preview.summary.dateRange && (
                <p className="text-movify-gray">📅 {formatDate(preview.summary.dateRange.start)} → {formatDate(preview.summary.dateRange.end)}</p>
              )}
              <p className="text-movify-gray">💰 Investimento total: {formatCurrency(preview.summary.totalSpend)}</p>
              <p className="text-movify-gray">🖱 Cliques: {preview.summary.totalClicks.toLocaleString("pt-BR")}</p>
              {preview.unmappedColumns.length > 0 && (
                <p className="text-amber-600 text-xs">⚠ Colunas não mapeadas: {preview.unmappedColumns.join(", ")}</p>
              )}
            </div>
          )}
        </div>

        <div className="flex gap-2 mt-6">
          <Button variant="secondary" onClick={onClose} className="flex-1">Cancelar</Button>
          <Button
            onClick={handleImport}
            loading={importing}
            disabled={!clientId || !preview}
            className="flex-1"
          >
            Confirmar importação
          </Button>
        </div>
      </div>
    </div>
  );
}
