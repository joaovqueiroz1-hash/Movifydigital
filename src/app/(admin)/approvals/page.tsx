import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { formatRelativeTime, getTypeIcon } from "@/lib/utils/formatters";

export default async function ApprovalsPage() {
  const supabase = await createClient();

  const { data: approvals } = await supabase
    .from("approvals")
    .select(`
      id, status, comment, version, swiped_at, created_at,
      task:tasks(id, title, type, client:clients(name, brand_colors)),
      client_user:profiles!client_user_id(name)
    `)
    .order("created_at", { ascending: false })
    .limit(50);

  const pending = approvals?.filter((a) => a.status === "pending") ?? [];
  const reviewed = approvals?.filter((a) => a.status !== "pending") ?? [];

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <h1 className="text-2xl font-semibold text-movify-dark">Aprovações</h1>

      {pending.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-movify-dark">Aguardando cliente</h2>
              <Badge variant="warning">{pending.length}</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-movify-border">
              {pending.map((a: any) => (
                <ApprovalRow key={a.id} approval={a} />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <h2 className="text-sm font-semibold text-movify-dark">Histórico de aprovações</h2>
        </CardHeader>
        <CardContent className="p-0">
          {reviewed.length === 0 ? (
            <p className="text-sm text-movify-muted text-center py-8">Nenhuma aprovação revisada ainda.</p>
          ) : (
            <div className="divide-y divide-movify-border">
              {reviewed.map((a: any) => (
                <ApprovalRow key={a.id} approval={a} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ApprovalRow({ approval }: { approval: any }) {
  const accentColor = approval.task?.client?.brand_colors?.[0] ?? "#1C1917";
  return (
    <div className="flex items-start gap-3 px-5 py-3">
      <div className="w-1.5 h-full rounded-full shrink-0 mt-1" style={{ backgroundColor: accentColor }} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm">{getTypeIcon(approval.task?.type)}</span>
          <p className="text-sm font-medium text-movify-dark">{approval.task?.title}</p>
          <span className="text-xs text-movify-muted">·</span>
          <p className="text-xs text-movify-muted">{approval.task?.client?.name}</p>
        </div>
        <div className="flex items-center gap-2 mt-1">
          <p className="text-xs text-movify-muted">{approval.client_user?.name}</p>
          {approval.swiped_at && (
            <p className="text-xs text-movify-muted">· {formatRelativeTime(approval.swiped_at)}</p>
          )}
          {approval.version > 1 && (
            <Badge variant="muted">v{approval.version}</Badge>
          )}
        </div>
        {approval.comment && (
          <div className="mt-1.5 text-xs text-red-600 bg-red-50 rounded-lg px-2 py-1.5">
            💬 {approval.comment}
          </div>
        )}
      </div>
      <Badge
        variant={
          approval.status === "approved" ? "success" :
          approval.status === "rejected" ? "danger" : "warning"
        }
      >
        {approval.status === "approved" ? "Aprovado" : approval.status === "rejected" ? "Reprovado" : "Pendente"}
      </Badge>
    </div>
  );
}
