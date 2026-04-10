import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { formatDate, getTypeIcon } from "@/lib/utils/formatters";

export default async function ClientHistoryPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: clientRecord } = await supabase
    .from("clients")
    .select("id")
    .eq("client_user_id", user.id)
    .single();

  if (!clientRecord) return null;

  const { data: assets } = await supabase
    .from("assets")
    .select(`
      id, url, thumbnail_url, file_name, content_type, created_at,
      task:tasks(title, publish_date, status, type, caption)
    `)
    .eq("client_id", clientRecord.id)
    .eq("is_reference", false)
    .order("created_at", { ascending: false });

  return (
    <div className="p-4">
      <h1 className="text-xl font-semibold text-movify-dark mb-4">Histórico de conteúdos</h1>

      {!assets?.length ? (
        <div className="text-center py-16">
          <div className="text-5xl mb-4">📂</div>
          <p className="text-movify-muted">Nenhum conteúdo publicado ainda.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {assets.map((asset: any) => (
            <div key={asset.id} className="bg-movify-white rounded-xl border border-movify-border overflow-hidden flex gap-3">
              {asset.thumbnail_url ? (
                <img src={asset.thumbnail_url} alt="" className="w-20 h-20 object-cover shrink-0" />
              ) : (
                <div className="w-20 h-20 bg-movify-cream flex items-center justify-center text-2xl shrink-0">
                  {getTypeIcon(asset.task?.type)}
                </div>
              )}
              <div className="flex-1 min-w-0 p-3">
                <p className="text-sm font-medium text-movify-dark truncate">{asset.task?.title}</p>
                {asset.task?.caption && (
                  <p className="text-xs text-movify-muted mt-1 line-clamp-2">{asset.task.caption}</p>
                )}
                <div className="flex items-center gap-2 mt-2">
                  {asset.task?.publish_date && (
                    <span className="text-xs text-movify-muted">{formatDate(asset.task.publish_date)}</span>
                  )}
                  <Badge variant="success">Publicado</Badge>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
