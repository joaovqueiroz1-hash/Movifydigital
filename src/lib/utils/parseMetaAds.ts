import * as XLSX from "xlsx";
import Papa from "papaparse";

const META_COLUMN_MAP: Record<string, string> = {
  "campaign name": "campaign_name",
  "ad set name": "adset_name",
  "ad name": "ad_name",
  "day": "date",
  "reporting starts": "date",
  "date": "date",
  "impressions": "impressions",
  "reach": "reach",
  "link clicks": "clicks",
  "clicks (all)": "clicks",
  "clicks": "clicks",
  "amount spent (brl)": "spend",
  "amount spent (r$)": "spend",
  "amount spent": "spend",
  "spend": "spend",
  "results": "conversions",
  "conversions": "conversions",
  "cost per result": "cost_per_result",
  "ctr (link click-through rate)": "ctr",
  "ctr (all)": "ctr",
  "ctr": "ctr",
  "cpm (cost per 1,000 impressions)": "cpm",
  "cpm": "cpm",
  "roas": "roas",
  "website purchase roas": "roas",
};

const GOOGLE_COLUMN_MAP: Record<string, string> = {
  "campaign": "campaign_name",
  "ad group": "adset_name",
  "ad": "ad_name",
  "day": "date",
  "date": "date",
  "impressions": "impressions",
  "clicks": "clicks",
  "cost": "spend",
  "cost (brl)": "spend",
  "conversions": "conversions",
  "cost / conv.": "cost_per_result",
  "ctr": "ctr",
  "avg. cpm": "cpm",
  "conv. value / cost": "roas",
};

export interface ParsedMetricRow {
  campaign_name?: string;
  adset_name?: string;
  ad_name?: string;
  date?: string;
  impressions: number;
  reach: number;
  clicks: number;
  spend: number;
  conversions: number;
  cost_per_result?: number;
  ctr?: number;
  cpm?: number;
  roas?: number;
}

export interface ParseResult {
  rows: ParsedMetricRow[];
  unmappedColumns: string[];
  summary: {
    rowCount: number;
    campaigns: number;
    totalSpend: number;
    totalImpressions: number;
    totalClicks: number;
    totalConversions: number;
    dateRange: { start: string; end: string } | null;
  };
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().trim().replace(/\s+/g, " ");
}

function toNumber(value: unknown): number {
  if (value === null || value === undefined || value === "") return 0;
  const str = String(value).replace(/[R$,\s]/g, "").replace(",", ".");
  const n = parseFloat(str);
  return isNaN(n) ? 0 : n;
}

function parseRows(headers: string[], rows: Record<string, unknown>[], source: "meta" | "google"): ParseResult {
  const columnMap = source === "meta" ? META_COLUMN_MAP : GOOGLE_COLUMN_MAP;
  const mapping: Record<string, string> = {};
  const unmappedColumns: string[] = [];

  headers.forEach((h) => {
    const normalized = normalizeHeader(h);
    if (columnMap[normalized]) {
      mapping[h] = columnMap[normalized];
    } else {
      // Fuzzy match: check if normalized header contains any key
      const fuzzy = Object.keys(columnMap).find((k) => normalized.includes(k) || k.includes(normalized));
      if (fuzzy) mapping[h] = columnMap[fuzzy];
      else unmappedColumns.push(h);
    }
  });

  const parsedRows: ParsedMetricRow[] = rows
    .filter((row) => Object.values(row).some((v) => v !== null && v !== ""))
    .map((row) => {
      const mapped: Partial<ParsedMetricRow> = {
        impressions: 0, reach: 0, clicks: 0, spend: 0, conversions: 0,
      };

      Object.entries(row).forEach(([col, val]) => {
        const field = mapping[col];
        if (!field) return;

        if (field === "date") {
          mapped.date = String(val).split(" ")[0];
        } else if (field === "campaign_name" || field === "adset_name" || field === "ad_name") {
          (mapped as Record<string, unknown>)[field] = String(val ?? "");
        } else {
          (mapped as Record<string, unknown>)[field] = toNumber(val);
        }
      });

      return mapped as ParsedMetricRow;
    });

  const campaigns = new Set(parsedRows.map((r) => r.campaign_name).filter(Boolean)).size;
  const dates = parsedRows.map((r) => r.date).filter(Boolean).sort() as string[];

  return {
    rows: parsedRows,
    unmappedColumns,
    summary: {
      rowCount: parsedRows.length,
      campaigns,
      totalSpend: parsedRows.reduce((s, r) => s + r.spend, 0),
      totalImpressions: parsedRows.reduce((s, r) => s + r.impressions, 0),
      totalClicks: parsedRows.reduce((s, r) => s + r.clicks, 0),
      totalConversions: parsedRows.reduce((s, r) => s + r.conversions, 0),
      dateRange: dates.length ? { start: dates[0], end: dates[dates.length - 1] } : null,
    },
  };
}

export async function parseMetricsFile(
  file: File,
  source: "meta" | "google" = "meta"
): Promise<ParseResult> {
  const isCSV = file.name.endsWith(".csv");

  if (isCSV) {
    return new Promise((resolve, reject) => {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (result) => {
          const headers = result.meta.fields ?? [];
          resolve(parseRows(headers, result.data as Record<string, unknown>[], source));
        },
        error: reject,
      });
    });
  }

  // XLSX
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const data = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
  const headers = Object.keys(data[0] ?? {});
  return parseRows(headers, data, source);
}
