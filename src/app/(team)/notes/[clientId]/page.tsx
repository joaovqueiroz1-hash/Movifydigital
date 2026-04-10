import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatRelativeTime } from "@/lib/utils/formatters";
import type { NoteCategory } from "@/types/database";

const CATEGORY_LABELS: Record<NoteCategory, string> = {
  preferences: "Preferências",
  client_feedback: "Feedback",
  decisions: "Decisões",
  references: "Referências",
  general: "Geral",
};

const CATEGORY_VARIANTS: Record<NoteCategory, "info" | "warning" | "success" | "muted" | "default"> = {
  preferences: "info",
  client_feedback: "warning",
  decisions: "success",
  references: "muted",
  general: "default",
};

export default async function NotesPage(props: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await props.params;
  const supabase = await createClient();

  const [{ data: client }, { data: notes }] = await Promise.all([
    supabase.from("clients").select("name").eq("id", clientId).single(),
    supabase
      .from("notes")
      .select("*, author:profiles!author_id(name, avatar_url)")
      .eq("client_id", clientId)
      .order("pinned", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-movify-dark">Notas</h1>
          {client?.name && <p className="text-sm text-movify-muted">{client.name}</p>}
        </div>
        <button className="h-9 px-3 rounded-lg bg-movify-dark text-movify-white text-sm font-medium hover:bg-movify-charcoal transition-colors">
          + Nova nota
        </button>
      </div>

      {!notes?.length ? (
        <div className="text-center py-16">
          <div className="text-4xl mb-4">📝</div>
          <p className="text-movify-muted">Nenhuma nota ainda para este cliente.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notes.map((note: any) => (
            <Card key={note.id} className={note.pinned ? "border-amber-300 bg-amber-50" : ""}>
              <div className="p-4">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-movify-cream flex items-center justify-center text-sm font-semibold text-movify-dark shrink-0">
                      {note.author?.name?.[0] ?? "?"}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-movify-dark">{note.author?.name}</p>
                      <p className="text-xs text-movify-muted">{formatRelativeTime(note.created_at)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {note.pinned && <span className="text-amber-500 text-sm">📌</span>}
                    <Badge variant={CATEGORY_VARIANTS[note.category as NoteCategory]}>
                      {CATEGORY_LABELS[note.category as NoteCategory]}
                    </Badge>
                  </div>
                </div>
                <p className="text-sm text-movify-dark whitespace-pre-wrap leading-relaxed">
                  {note.content}
                </p>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
