import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TeamLayout } from "@/components/layouts/TeamLayout";

export default async function TeamRootLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("name, email, avatar_url, role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "member" && profile?.role !== "admin") redirect("/login");

  return (
    <TeamLayout profile={profile ?? undefined}>
      {children}
    </TeamLayout>
  );
}
