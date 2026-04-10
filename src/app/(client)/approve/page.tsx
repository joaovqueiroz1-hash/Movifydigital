import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SwipeCard } from "@/components/shared/SwipeCard";

export default async function ApprovePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Get the client record for this user
  const { data: clientRecord } = await supabase
    .from("clients")
    .select("id, name")
    .eq("client_user_id", user.id)
    .single();

  if (!clientRecord) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
        <div className="text-4xl mb-4">🔗</div>
        <h2 className="text-lg font-semibold text-movify-dark mb-2">
          Conta não vinculada
        </h2>
        <p className="text-sm text-movify-muted">
          Seu acesso ainda não foi vinculado a um cliente. Entre em contato com a agência.
        </p>
      </div>
    );
  }

  // Fetch tasks awaiting client approval
  const { data: tasks } = await supabase
    .from("tasks")
    .select(`
      id, title, caption, type, publish_date, version,
      client:clients(name),
      assets(url, thumbnail_url, content_type),
      approval:approvals(id)
    `)
    .eq("client_id", clientRecord.id)
    .eq("status", "awaiting_client")
    .order("created_at");

  return (
    <div className="h-[calc(100vh-7rem)] flex flex-col">
      {tasks?.length === 0 ? (
        <div className="flex flex-col items-center justify-center flex-1 px-6 text-center">
          <div className="text-5xl mb-5">✨</div>
          <h2 className="text-xl font-semibold text-movify-dark mb-2">
            Nenhum conteúdo pendente
          </h2>
          <p className="text-sm text-movify-muted">
            Nossa equipe está produzindo novidades em breve!
          </p>
        </div>
      ) : (
        <SwipeCard
          tasks={(tasks ?? []) as any}
          clientUserId={user.id}
        />
      )}
    </div>
  );
}
