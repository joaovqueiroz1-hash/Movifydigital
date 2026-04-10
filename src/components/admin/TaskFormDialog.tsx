"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { createTask } from "@/app/actions/task-actions";

export interface TaskFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  clients: { id: string; name: string }[];
}

export function TaskFormDialog({ isOpen, onClose, clients }: TaskFormDialogProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const result = await createTask(formData);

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
      title="Nova Tarefa"
      description="Crie uma nova requisição para a equipe."
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 text-sm text-red-600 bg-red-50 rounded-lg">
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-movify-dark">Título da Tarefa</label>
          <Input name="title" required placeholder="Ex: Carrossel Dia das Mães" />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-movify-dark">Cliente</label>
          <Select name="client_id" required defaultValue="">
            <option value="" disabled>Selecione o Cliente</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-movify-dark">Tipo</label>
            <Select name="type" required defaultValue="feed_post">
              <option value="feed_post">Post Feed</option>
              <option value="story">Story</option>
              <option value="reels">Reels</option>
              <option value="carousel">Carrossel</option>
              <option value="ad_creative">Criativo (Tráfego)</option>
              <option value="other">Outro</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-movify-dark">Prioridade</label>
            <Select name="priority" required defaultValue="medium">
              <option value="low">Baixa</option>
              <option value="medium">Média</option>
              <option value="high">Alta</option>
              <option value="urgent">Urgente 🔥</option>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-movify-dark">Data de Entrega</label>
          <Input type="date" name="due_date" />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-movify-dark">Briefing / Detalhes</label>
          <Textarea 
            name="briefing" 
            placeholder="Descreva o que precisa ser feito..." 
            className="h-24 resize-none"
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
            {loading ? "Criando..." : "Criar Tarefa"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
