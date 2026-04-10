"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { createClientRecord } from "@/app/actions/client-actions";

export interface ClientFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ClientFormDialog({ isOpen, onClose }: ClientFormDialogProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const result = await createClientRecord(formData);

    setLoading(false);

    if (result.error) {
      setError(result.error);
    } else {
      onClose();
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Novo Cliente"
      description="Cadastre um novo cliente na agência."
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 text-sm text-red-600 bg-red-50 rounded-lg">
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-movify-dark">Nome da Empresa / Cliente</label>
          <Input name="name" required placeholder="Ex: Movify Barber" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-movify-dark">CNPJ (Opcional)</label>
            <Input name="cnpj" placeholder="00.000.000/0000-00" />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-movify-dark">Status</label>
            <Select name="status" defaultValue="active">
              <option value="active">Ativo</option>
              <option value="paused">Pausado</option>
              <option value="cancelled">Cancelado</option>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-movify-dark">Valor do Contrato (Mensalidade)</label>
          <Input 
            name="contract_value" 
            type="number" 
            step="0.01" 
            placeholder="Ex: 1500.00" 
          />
        </div>

        <div className="pt-2 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="text-sm font-medium text-movify-muted hover:text-movify-dark transition-colors"
          >
            Cancelar
          </button>
          <Button type="submit" disabled={loading}>
            {loading ? "Cadastrando..." : "Cadastrar Cliente"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
