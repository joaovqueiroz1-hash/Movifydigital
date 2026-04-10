import type { TaskStatus, TaskPriority, TaskType, ClientStatus } from "@/types/database";

export function formatCurrency(value: number, currency = "BRL"): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
  }).format(date);
}

export function formatDateLong(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMin < 1) return "agora";
  if (diffMin < 60) return `há ${diffMin}min`;
  if (diffHours < 24) return `há ${diffHours}h`;
  if (diffDays === 1) return "ontem";
  if (diffDays < 7) return `há ${diffDays} dias`;
  return formatDate(dateStr.split("T")[0]);
}

export function getStatusLabel(status: TaskStatus): string {
  const labels: Record<TaskStatus, string> = {
    briefing: "Briefing",
    todo: "A fazer",
    in_progress: "Em andamento",
    internal_review: "Revisão interna",
    awaiting_client: "Aguardando cliente",
    approved: "Aprovado",
    scheduled: "Agendado",
    published: "Publicado",
  };
  return labels[status] ?? status;
}

export function getPriorityLabel(priority: TaskPriority): string {
  const labels: Record<TaskPriority, string> = {
    urgent: "Urgente",
    high: "Alta",
    medium: "Média",
    low: "Baixa",
  };
  return labels[priority] ?? priority;
}

export function getTypeLabel(type: TaskType): string {
  const labels: Record<TaskType, string> = {
    feed_post: "Feed",
    story: "Story",
    reels: "Reels",
    carousel: "Carrossel",
    ad_creative: "Anúncio",
    other: "Outro",
  };
  return labels[type] ?? type;
}

export function getTypeIcon(type: TaskType): string {
  const icons: Record<TaskType, string> = {
    feed_post: "📸",
    story: "📱",
    reels: "🎬",
    carousel: "🎠",
    ad_creative: "📣",
    other: "📄",
  };
  return icons[type] ?? "📄";
}

export function getClientStatusLabel(status: ClientStatus): string {
  const labels: Record<ClientStatus, string> = {
    active: "Ativo",
    paused: "Pausado",
    cancelled: "Cancelado",
  };
  return labels[status] ?? status;
}

export function getStatusColor(status: TaskStatus): string {
  const colors: Record<TaskStatus, string> = {
    briefing: "#94A3B8",
    todo: "#64748B",
    in_progress: "#3B82F6",
    internal_review: "#F59E0B",
    awaiting_client: "#8B5CF6",
    approved: "#10B981",
    scheduled: "#06B6D4",
    published: "#059669",
  };
  return colors[status] ?? "#94A3B8";
}
