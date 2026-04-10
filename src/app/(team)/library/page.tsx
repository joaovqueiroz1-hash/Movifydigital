import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils/formatters";

export default async function LibraryPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Members see assets from their assigned clients
  const { data: assets } = await supabase
    .from("assets")
    .select(`
      id, url, thumbnail_url, file_name, content_type, created_at,
      task:tasks(title, publish_date, status),
      client:clients(name, brand_colors)
    `)
    .eq("is_reference", false)
    .order("created_at", { ascending: false })
    .limit(60);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-movify-dark">Biblioteca de criativos</h1>
        <p className="text-sm text-movify-muted">{assets?.length ?? 0} itens</p>
      </div>

      {!assets?.length ? (
        <div className="text-center py-20">
          <div className="text-5xl mb-4">🖼</div>
          <p className="text-lg font-medium text-movify-dark mb-2">Biblioteca vazia</p>
          <p className="text-sm text-movify-muted">Os criativos aprovados aparecerão aqui.</p>
        </div>
      ) : (
        <div className="columns-2 sm:columns-3 lg:columns-4 xl:columns-5 gap-3">
          {assets.map((asset: any) => (
            <div key={asset.id} className="break-inside-avoid mb-3 rounded-xl overflow-hidden border border-movify-border bg-movify-white hover:shadow-md transition-shadow group">
              {asset.content_type === "video" ? (
                <div className="bg-movify-cream aspect-video flex items-center justify-center">
                  <span className="text-3xl">🎬</span>
                </div>
              ) : (
                <img
                  src={asset.thumbnail_url ?? asset.url}
                  alt={asset.file_name ?? ""}
                  className="w-full object-cover"
                  loading="lazy"
                />
              )}
              <div className="p-2">
                <p className="text-xs font-medium text-movify-dark truncate">{asset.task?.title}</p>
                <div className="flex items-center justify-between mt-1">
                  <p className="text-xs text-movify-muted">{asset.client?.name}</p>
                  {asset.task?.publish_date && (
                    <p className="text-xs text-movify-muted">{formatDate(asset.task.publish_date)}</p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
