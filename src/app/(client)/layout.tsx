import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ClientLayout } from "@/components/layouts/ClientLayout";

export default async function ClientRootLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("name, email, role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "client" && profile?.role !== "admin") redirect("/login");

  // Fetch client name for the header
  const { data: client } = await supabase
    .from("clients")
    .select("name")
    .eq("client_user_id", user.id)
    .single();

  return (
    <ClientLayout clientName={client?.name} profile={profile ?? undefined}>
      {children}
    </ClientLayout>
  );
}
