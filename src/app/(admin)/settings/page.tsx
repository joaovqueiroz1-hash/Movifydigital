import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("name, email, avatar_url")
    .eq("id", user!.id)
    .single();

  const { data: members } = await supabase
    .from("profiles")
    .select("id, name, email, role, created_at")
    .order("name");

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-semibold text-movify-dark">Configurações</h1>

      <Card>
        <CardHeader><h2 className="text-sm font-semibold text-movify-dark">Perfil</h2></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-movify-cream flex items-center justify-center text-2xl font-semibold text-movify-dark">
              {profile?.name?.[0] ?? "A"}
            </div>
            <div>
              <p className="font-semibold text-movify-dark">{profile?.name}</p>
              <p className="text-sm text-movify-muted">{profile?.email}</p>
              <p className="text-xs text-movify-muted mt-0.5">Admin</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-movify-dark">Membros da equipe</h2>
            <button className="h-8 px-3 rounded-lg bg-movify-dark text-movify-white text-xs font-medium hover:bg-movify-charcoal transition-colors">
              Convidar
            </button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-movify-border">
            {members?.map((m) => (
              <div key={m.id} className="flex items-center gap-3 px-5 py-3">
                <div className="w-9 h-9 rounded-full bg-movify-cream flex items-center justify-center text-sm font-semibold text-movify-dark shrink-0">
                  {m.name[0]}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-movify-dark">{m.name}</p>
                  <p className="text-xs text-movify-muted">{m.email}</p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  m.role === "admin" ? "bg-movify-dark text-movify-white" :
                  m.role === "member" ? "bg-movify-cream text-movify-gray" :
                  "bg-blue-100 text-blue-700"
                }`}>
                  {m.role === "admin" ? "Admin" : m.role === "member" ? "Membro" : "Cliente"}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><h2 className="text-sm font-semibold text-movify-dark">Agência</h2></CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-movify-dark flex items-center justify-center">
              <span className="font-display text-xl font-bold text-movify-white">m</span>
            </div>
            <div>
              <p className="font-semibold text-movify-dark">Movify Digital</p>
              <p className="text-xs text-movify-muted mt-0.5">Tech House de Performance</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
