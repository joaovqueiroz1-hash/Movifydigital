export type UserRole = "admin" | "member" | "client";
export type ClientStatus = "active" | "paused" | "cancelled";
export type TaskStatus =
  | "briefing"
  | "todo"
  | "in_progress"
  | "internal_review"
  | "awaiting_client"
  | "approved"
  | "scheduled"
  | "published";
export type TaskPriority = "urgent" | "high" | "medium" | "low";
export type TaskType =
  | "feed_post"
  | "story"
  | "reels"
  | "carousel"
  | "ad_creative"
  | "other";
export type ApprovalStatus = "pending" | "approved" | "rejected";
export type ContentType = "image" | "video" | "carousel" | "document";
export type NoteCategory =
  | "preferences"
  | "client_feedback"
  | "decisions"
  | "references"
  | "general";
export type NotificationType =
  | "task_assigned"
  | "task_review"
  | "content_ready"
  | "approval_result"
  | "task_overdue"
  | "approval_timeout"
  | "contract_expiring"
  | "payment_pending"
  | "metrics_imported";
export type FinancialType = "revenue" | "expense";

export interface Profile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Client {
  id: string;
  name: string;
  cnpj: string | null;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  instagram: string | null;
  website: string | null;
  services: string[];
  contract_value: number | null;
  contract_start: string | null;
  contract_end: string | null;
  payment_method: string | null;
  tone_of_voice: string | null;
  target_audience: string | null;
  status: ClientStatus;
  logo_url: string | null;
  brand_colors: string[];
  assigned_member_id: string | null;
  client_user_id: string | null;
  posts_per_month: number;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  title: string;
  client_id: string;
  type: TaskType;
  status: TaskStatus;
  priority: TaskPriority;
  assigned_to: string | null;
  created_by: string | null;
  due_date: string | null;
  publish_date: string | null;
  briefing: string | null;
  caption: string | null;
  internal_notes: string | null;
  version: number;
  parent_task_id: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface Asset {
  id: string;
  task_id: string;
  client_id: string;
  url: string;
  thumbnail_url: string | null;
  file_name: string | null;
  file_size: number | null;
  content_type: ContentType;
  mime_type: string | null;
  version: number;
  is_reference: boolean;
  created_at: string;
}

export interface Approval {
  id: string;
  task_id: string;
  client_user_id: string;
  status: ApprovalStatus;
  comment: string | null;
  version: number;
  swiped_at: string | null;
  created_at: string;
}

export interface MetricImport {
  id: string;
  client_id: string;
  imported_by: string;
  source: string;
  period_start: string;
  period_end: string;
  raw_file_url: string | null;
  file_name: string | null;
  row_count: number | null;
  created_at: string;
}

export interface MetricRow {
  id: string;
  import_id: string;
  client_id: string;
  campaign_name: string | null;
  adset_name: string | null;
  ad_name: string | null;
  date: string | null;
  impressions: number;
  reach: number;
  clicks: number;
  spend: number;
  conversions: number;
  cost_per_result: number | null;
  ctr: number | null;
  cpm: number | null;
  roas: number | null;
  created_at: string;
}

export interface Note {
  id: string;
  client_id: string;
  author_id: string;
  content: string;
  category: NoteCategory;
  pinned: boolean;
  created_at: string;
  updated_at: string;
}

export interface FinancialEntry {
  id: string;
  client_id: string | null;
  type: FinancialType;
  amount: number;
  description: string | null;
  month: string;
  is_paid: boolean;
  paid_at: string | null;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  payload: Record<string, unknown>;
  read: boolean;
  read_at: string | null;
  created_at: string;
}

// Extended types with joins
export interface TaskWithRelations extends Task {
  client?: Client;
  assigned_profile?: Profile;
  assets?: Asset[];
  approvals?: Approval[];
}

export interface ClientWithRelations extends Client {
  assigned_member?: Profile;
  tasks?: Task[];
}
