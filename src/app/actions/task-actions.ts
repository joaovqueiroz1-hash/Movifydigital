"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createTask(formData: FormData) {
  const supabase = await createClient();

  const title = formData.get("title") as string;
  const clientId = formData.get("client_id") as string;
  const type = formData.get("type") as string;
  const priority = formData.get("priority") as string;
  const dueDate = formData.get("due_date") as string;
  const briefing = formData.get("briefing") as string;

  if (!title || !clientId) {
    return { error: "Título e Cliente são obrigatórios." };
  }

  const { data, error } = await supabase
    .from("tasks")
    .insert([
      {
        title,
        client_id: clientId,
        type: type || "feed_post",
        priority: priority || "medium",
        status: "todo",
        due_date: dueDate || null,
        briefing: briefing || null,
      },
    ])
    .select();

  if (error) {
    console.error("Error creating task:", error.message);
    return { error: error.message };
  }

  revalidatePath("/(admin)/tasks");
  revalidatePath("/(team)/my-tasks");
  
  return { data };
}
