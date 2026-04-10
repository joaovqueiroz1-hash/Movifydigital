import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { formatCurrency, formatDateLong, getClientStatusLabel, getStatusLabel, getTypeIcon } from "@/lib/utils/formatters";
import Link from "next/link";

export default async function ClientDetailPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const supabase = await createClient();

  const { data: client } = await supabase
    .from("clients")
    .select(`
      *,
      assigned_member:profiles!assigned_member_id(name, email, avatar_url),
      tasks(id, title, status, priority, type, due_date, publish_date)
    `)
    .eq("id", id)
    .single();

  if (!client) notFound();

  const accentColor = client.brand_colors?.[0] ?? "#1C1917";

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-movify-muted">
        <Link href="/admin/clients" className="hover:text-movify-dark">Clientes</Link>
        <span>/</span>
        <span className="text-movify-dark font-medium">{client.name}</span>
      </div>

      {/* Header */}
      <div className="flex items-start gap-4">
        {client.logo_url ? (
          <img src={client.logo_url} alt={client.name} className="w-16 h-16 rounded-xl object-contain border border-movify-border" />
        ) : (
          <div
            className="w-16 h-16 rounded-xl flex items-center justify-center text-white text-xl font-bold"
            style={{ backgroundColor: accentColor }}
          >
            {client.name[0]}
          </div>
        )}
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-semibold text-movify-dark">{client.name}</h1>
            <Badge variant={client.status === "active" ? "success" : client.status === "paused" ? "warning" : "danger"}>
              {getClientStatusLabel(client.status)}
            </Badge>
          </div>
          {client.contact_email && (
            <p className="text-sm text-movify-muted mt-1">{client.contact_email}</p>
          )}
        </div>
        <Link
          href={`/admin/clients/${id}/edit`}
          className="h-9 px-3 rounded-lg border border-movify-border text-sm font-medium text-movify-gray hover:text-movify-dark hover:border-movify-muted transition-colors inline-flex items-center"
        >
          Editar
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: details */}
        <div className="lg:col-span-1 space-y-4">
          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold text-movify-dark">Contrato</h2>
            </CardHeader>
            <CardContent className="space-y-3">
              {client.contract_value && (
                <InfoRow label="Valor mensal" value={formatCurrency(client.contract_value)} />
              )}
              {client.contract_start && (
                <InfoRow label="Início" value={formatDateLong(client.contract_start)} />
              )}
              {client.contract_end && (
                <InfoRow label="Vencimento" value={formatDateLong(client.contract_end)} />
              )}
              {client.payment_method && (
                <InfoRow label="Pagamento" value={client.payment_method} />
              )}
              <InfoRow label="Posts/mês" value={String(client.posts_per_month)} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold text-movify-dark">Contato</h2>
            </CardHeader>
            <CardContent className="space-y-3">
              {client.contact_name && <InfoRow label="Nome" value={client.contact_name} />}
              {client.contact_email && <InfoRow label="E-mail" value={client.contact_email} />}
              {client.contact_phone && <InfoRow label="Telefone" value={client.contact_phone} />}
              {client.instagram && <InfoRow label="Instagram" value={`@${client.instagram}`} />}
              {client.website && (
                <InfoRow
                  label="Website"
                  value={
                    <a href={client.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline truncate block">
                      {client.website}
                    </a>
                  }
                />
              )}
            </CardContent>
          </Card>

          {client.services?.length > 0 && (
            <Card>
              <CardHeader><h2 className="text-sm font-semibold text-movify-dark">Serviços</h2></CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-1.5">
                  {client.services.map((s: string) => (
                    <Badge key={s} variant="muted">{s}</Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {client.brand_colors?.length > 0 && (
            <Card>
              <CardHeader><h2 className="text-sm font-semibold text-movify-dark">Cores da marca</h2></CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  {client.brand_colors.map((color: string) => (
                    <div key={color} className="flex flex-col items-center gap-1">
                      <div className="w-8 h-8 rounded-lg border border-movify-border" style={{ backgroundColor: color }} />
                      <span className="text-xs text-movify-muted">{color}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {client.assigned_member && (
            <Card>
              <CardHeader><h2 className="text-sm font-semibold text-movify-dark">Responsável</h2></CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-movify-cream flex items-center justify-center text-sm font-semibold text-movify-dark">
                    {client.assigned_member.name[0]}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-movify-dark">{client.assigned_member.name}</p>
                    <p className="text-xs text-movify-muted">{client.assigned_member.email}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: tasks */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-movify-dark">
                  Tarefas ({client.tasks?.length ?? 0})
                </h2>
                <Link href={`/admin/tasks?client=${id}`} className="text-xs text-movify-muted hover:text-movify-dark">
                  Ver no Kanban →
                </Link>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {!client.tasks?.length ? (
                <p className="text-sm text-movify-muted text-center py-10">
                  Nenhuma tarefa ainda.
                </p>
              ) : (
                <div className="divide-y divide-movify-border">
                  {client.tasks.map((task: any) => (
                    <div key={task.id} className="flex items-center gap-3 px-5 py-3">
                      <span className="text-base">{getTypeIcon(task.type)}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-movify-dark truncate">{task.title}</p>
                        <p className="text-xs text-movify-muted">{getStatusLabel(task.status)}</p>
                      </div>
                      {task.due_date && (
                        <p className="text-xs text-movify-muted shrink-0">{task.due_date}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-xs text-movify-muted shrink-0">{label}</span>
      <span className="text-sm text-movify-dark text-right">{value}</span>
    </div>
  );
}
