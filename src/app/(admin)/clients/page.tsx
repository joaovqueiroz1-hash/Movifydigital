import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, getClientStatusLabel } from "@/lib/utils/formatters";
import type { ClientStatus } from "@/types/database";

export default async function ClientsPage() {
  const supabase = await createClient();

  const { data: clients } = await supabase
    .from("clients")
    .select(`
      id, name, status, contract_value, services, logo_url, brand_colors,
      posts_per_month,
      assigned_member:profiles!assigned_member_id(name),
      tasks:tasks(count)
    `)
    .order("name");

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-movify-dark">Clientes</h1>
          <p className="text-sm text-movify-muted mt-0.5">
            {clients?.length ?? 0} clientes cadastrados
          </p>
        </div>
        <Link
          href="/admin/clients/new"
          className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-movify-dark text-movify-white text-sm font-medium hover:bg-movify-charcoal transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Novo cliente
        </Link>
      </div>

      {!clients?.length ? (
        <div className="text-center py-20">
          <div className="text-4xl mb-4">🏢</div>
          <h3 className="text-lg font-medium text-movify-dark mb-2">
            Nenhum cliente ainda
          </h3>
          <p className="text-sm text-movify-muted mb-6">
            Crie o primeiro cliente para começar.
          </p>
          <Link
            href="/admin/clients/new"
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-movify-dark text-movify-white text-sm font-medium hover:bg-movify-charcoal transition-colors"
          >
            Criar cliente →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {clients.map((client: any) => (
            <ClientCard key={client.id} client={client} />
          ))}
        </div>
      )}
    </div>
  );
}

function ClientCard({ client }: { client: any }) {
  const statusVariant: Record<ClientStatus, "success" | "warning" | "danger" | "muted"> = {
    active: "success",
    paused: "warning",
    cancelled: "danger",
  };

  const accentColor = client.brand_colors?.[0] ?? "#1C1917";

  return (
    <Link href={`/admin/clients/${client.id}`}>
      <div className="bg-movify-white rounded-xl border border-movify-border p-5 hover:border-movify-muted hover:shadow-sm transition-all cursor-pointer">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            {client.logo_url ? (
              <img src={client.logo_url} alt={client.name} className="w-10 h-10 rounded-lg object-contain border border-movify-border" />
            ) : (
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center text-white text-sm font-bold"
                style={{ backgroundColor: accentColor }}
              >
                {client.name[0]}
              </div>
            )}
            <div>
              <h3 className="font-semibold text-movify-dark text-sm leading-tight">{client.name}</h3>
              {client.assigned_member?.name && (
                <p className="text-xs text-movify-muted mt-0.5">{client.assigned_member.name}</p>
              )}
            </div>
          </div>
          <Badge variant={statusVariant[client.status as ClientStatus]}>
            {getClientStatusLabel(client.status)}
          </Badge>
        </div>

        {/* Contract value */}
        {client.contract_value && (
          <p className="text-lg font-bold text-movify-dark mb-3">
            {formatCurrency(client.contract_value)}
            <span className="text-xs font-normal text-movify-muted">/mês</span>
          </p>
        )}

        {/* Services */}
        {client.services?.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {client.services.slice(0, 3).map((s: string) => (
              <Badge key={s} variant="muted">{s}</Badge>
            ))}
            {client.services.length > 3 && (
              <Badge variant="muted">+{client.services.length - 3}</Badge>
            )}
          </div>
        )}

        {/* Posts progress */}
        <div className="mt-3">
          <div className="flex justify-between text-xs text-movify-muted mb-1">
            <span>Posts do mês</span>
            <span>{client.tasks?.[0]?.count ?? 0} de {client.posts_per_month}</span>
          </div>
          <div className="h-1.5 bg-movify-cream rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${Math.min(100, ((client.tasks?.[0]?.count ?? 0) / client.posts_per_month) * 100)}%`,
                backgroundColor: accentColor,
              }}
            />
          </div>
        </div>
      </div>
    </Link>
  );
}
