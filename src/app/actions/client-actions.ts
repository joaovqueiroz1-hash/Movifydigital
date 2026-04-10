"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createClientRecord(formData: FormData) {
  const supabase = await createClient();

  const name = formData.get("name") as string;
  const cnpj = formData.get("cnpj") as string;
  const contractValue = formData.get("contract_value") ? Number(formData.get("contract_value")) : null;
  const status = formData.get("status") as string;

  if (!name) {
    return { error: "Nome do cliente é obrigatório." };
  }

  const { data, error } = await supabase
    .from("clients")
    .insert([
      {
        name,
        cnpj: cnpj || null,
        contract_value: contractValue,
        status: status || "active",
      },
    ])
    .select();

  if (error) {
    console.error("Error creating client:", error.message);
    return { error: error.message };
  }

  // Revalidate routes that display clients
  revalidatePath("/(admin)/clients");
  revalidatePath("/(admin)/dashboard");
  
  return { data };
}
