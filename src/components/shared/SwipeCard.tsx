"use client";

import { useState, useRef } from "react";
import { motion, useMotionValue, useTransform, AnimatePresence } from "framer-motion";
import { createClient } from "@/lib/supabase/client";

interface ApprovalTask {
  id: string;
  title: string;
  caption: string | null;
  type: string;
  publish_date: string | null;
  version: number;
  client?: { name: string };
  assets?: { url: string; thumbnail_url: string | null; content_type: string }[];
  approval?: { id: string };
}

interface SwipeCardProps {
  tasks: ApprovalTask[];
  clientUserId: string;
  onComplete?: (approved: number, rejected: number) => void;
}

export function SwipeCard({ tasks: initialTasks, clientUserId, onComplete }: SwipeCardProps) {
  const [queue, setQueue] = useState(initialTasks);
  const [approved, setApproved] = useState(0);
  const [rejected, setRejected] = useState(0);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectComment, setRejectComment] = useState("");
  const [pendingReject, setPendingReject] = useState<ApprovalTask | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [currentAsset, setCurrentAsset] = useState(0);
  const [done, setDone] = useState(false);

  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-15, 15]);
  const approveOpacity = useTransform(x, [30, 100], [0, 1]);
  const rejectOpacity = useTransform(x, [-100, -30], [1, 0]);
  const bgColor = useTransform(x, [-150, 0, 150], ["#FEF2F2", "#FFFFFF", "#F0FDF4"]);

  const current = queue[0];
  const DRAG_THRESHOLD = 100;

  async function handleApprove(task: ApprovalTask) {
    setSubmitting(true);
    const supabase = createClient();

    if (task.approval?.id) {
      await supabase
        .from("approvals")
        .update({ status: "approved", swiped_at: new Date().toISOString() })
        .eq("id", task.approval.id);
    } else {
      await supabase.from("approvals").insert({
        task_id: task.id,
        client_user_id: clientUserId,
        status: "approved",
        version: task.version,
        swiped_at: new Date().toISOString(),
      });
    }

    await supabase
      .from("tasks")
      .update({ status: "approved" })
      .eq("id", task.id);

    setApproved((n) => n + 1);
    next();
    setSubmitting(false);
  }

  async function handleRejectConfirm() {
    if (!pendingReject || !rejectComment.trim()) return;
    setSubmitting(true);
    const supabase = createClient();

    if (pendingReject.approval?.id) {
      await supabase
        .from("approvals")
        .update({
          status: "rejected",
          comment: rejectComment,
          swiped_at: new Date().toISOString(),
        })
        .eq("id", pendingReject.approval.id);
    } else {
      await supabase.from("approvals").insert({
        task_id: pendingReject.id,
        client_user_id: clientUserId,
        status: "rejected",
        comment: rejectComment,
        version: pendingReject.version,
        swiped_at: new Date().toISOString(),
      });
    }

    await supabase
      .from("tasks")
      .update({ status: "in_progress", internal_notes: `Reprovado pelo cliente: ${rejectComment}` })
      .eq("id", pendingReject.id);

    setRejected((n) => n + 1);
    setShowRejectModal(false);
    setRejectComment("");
    setPendingReject(null);
    next();
    setSubmitting(false);
  }

  function next() {
    setCurrentAsset(0);
    setQueue((prev) => prev.slice(1));
    x.set(0);
    if (queue.length <= 1) {
      setDone(true);
      onComplete?.(approved, rejected);
    }
  }

  function handleDragEnd(_: unknown, info: { offset: { x: number } }) {
    if (!current) return;
    if (info.offset.x > DRAG_THRESHOLD) {
      handleApprove(current);
    } else if (info.offset.x < -DRAG_THRESHOLD) {
      setPendingReject(current);
      setShowRejectModal(true);
      x.set(0);
    } else {
      x.set(0);
    }
  }

  if (done) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
        <div className="text-6xl mb-6">🎉</div>
        <h2 className="text-2xl font-display font-bold text-movify-dark mb-2">
          Tudo revisado!
        </h2>
        <p className="text-movify-muted mb-2">
          {approved} aprovados · {rejected} para ajuste
        </p>
        <p className="text-sm text-movify-muted mt-4">
          Nossa equipe já foi notificada. Em breve novidades!
        </p>
      </div>
    );
  }

  if (!current) return null;

  const assets = current.assets ?? [];
  const hasAssets = assets.length > 0;

  return (
    <div className="flex flex-col items-center justify-between h-full px-4 py-6 max-w-md mx-auto w-full">
      {/* Counter */}
      <div className="flex items-center gap-2 mb-4">
        <span className="text-sm font-medium text-movify-dark">
          {queue.length} pendente{queue.length !== 1 ? "s" : ""}
        </span>
        <div className="flex gap-1">
          {initialTasks.slice(0, 7).map((_, i) => (
            <div
              key={i}
              className={`w-2 h-2 rounded-full transition-colors ${
                i < initialTasks.length - queue.length
                  ? "bg-movify-dark"
                  : "bg-movify-border"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Card stack */}
      <div className="relative w-full flex-1 flex items-center justify-center">
        {/* Background cards (stack illusion) */}
        {queue[2] && (
          <div className="absolute inset-0 rounded-2xl bg-movify-white border border-movify-border scale-[0.92] translate-y-3 opacity-50" />
        )}
        {queue[1] && (
          <div className="absolute inset-0 rounded-2xl bg-movify-white border border-movify-border scale-[0.96] translate-y-1.5 opacity-75" />
        )}

        {/* Active card */}
        <AnimatePresence>
          <motion.div
            key={current.id}
            style={{ x, rotate, backgroundColor: bgColor }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.7}
            onDragEnd={handleDragEnd}
            className="absolute inset-0 rounded-2xl border border-movify-border shadow-sm overflow-hidden flex flex-col cursor-grab active:cursor-grabbing select-none"
          >
            {/* Approve indicator */}
            <motion.div
              style={{ opacity: approveOpacity }}
              className="absolute top-6 left-6 z-10 rotate-[-15deg] border-4 border-green-500 rounded-lg px-3 py-1"
            >
              <span className="text-green-500 text-xl font-bold">✓ APROVAR</span>
            </motion.div>

            {/* Reject indicator */}
            <motion.div
              style={{ opacity: rejectOpacity }}
              className="absolute top-6 right-6 z-10 rotate-[15deg] border-4 border-red-500 rounded-lg px-3 py-1"
            >
              <span className="text-red-500 text-xl font-bold">✗ REVISAR</span>
            </motion.div>

            {/* Media */}
            <div className="flex-1 bg-movify-cream flex items-center justify-center overflow-hidden">
              {hasAssets ? (
                <div className="relative w-full h-full">
                  <img
                    src={assets[currentAsset].thumbnail_url || assets[currentAsset].url}
                    alt={current.title}
                    className="w-full h-full object-contain"
                    draggable={false}
                  />
                  {assets.length > 1 && (
                    <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">
                      {assets.map((_, i) => (
                        <button
                          key={i}
                          onClick={(e) => { e.stopPropagation(); setCurrentAsset(i); }}
                          className={`w-2 h-2 rounded-full transition-colors ${i === currentAsset ? "bg-movify-dark" : "bg-movify-white/70"}`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3 text-movify-muted p-8 text-center">
                  <span className="text-5xl">📄</span>
                  <p className="text-sm">Sem preview disponível</p>
                </div>
              )}
            </div>

            {/* Info */}
            <div className="p-4 bg-movify-white border-t border-movify-border">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-movify-muted uppercase tracking-wide">
                  {current.type.replace("_", " ")}
                </span>
                {current.version > 1 && (
                  <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-medium">
                    v{current.version}
                  </span>
                )}
              </div>
              <h3 className="text-base font-semibold text-movify-dark mb-1">
                {current.title}
              </h3>
              {current.publish_date && (
                <p className="text-xs text-movify-muted mb-2">
                  Publicação prevista: {current.publish_date}
                </p>
              )}
              {current.caption && (
                <p className="text-sm text-movify-gray line-clamp-3 leading-relaxed">
                  {current.caption}
                </p>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-8 mt-6">
        <button
          onClick={() => { setPendingReject(current); setShowRejectModal(true); }}
          disabled={submitting}
          className="w-16 h-16 rounded-full bg-red-100 border-2 border-red-300 flex items-center justify-center text-2xl hover:bg-red-200 hover:scale-105 transition-all disabled:opacity-50"
        >
          ✗
        </button>
        <p className="text-xs text-movify-muted">ou deslize</p>
        <button
          onClick={() => handleApprove(current)}
          disabled={submitting}
          className="w-16 h-16 rounded-full bg-green-100 border-2 border-green-300 flex items-center justify-center text-2xl hover:bg-green-200 hover:scale-105 transition-all disabled:opacity-50"
        >
          ✓
        </button>
      </div>

      {/* Reject modal */}
      <AnimatePresence>
        {showRejectModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 px-4"
          >
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 50, opacity: 0 }}
              className="bg-movify-white rounded-2xl p-6 w-full max-w-sm shadow-xl"
            >
              <h3 className="text-lg font-semibold text-movify-dark mb-1">
                O que precisa mudar?
              </h3>
              <p className="text-sm text-movify-muted mb-4">
                Descreva o que deve ser ajustado nesse conteúdo.
              </p>
              <textarea
                value={rejectComment}
                onChange={(e) => setRejectComment(e.target.value)}
                placeholder="Ex: Trocar a imagem, ajustar a legenda, mudar a chamada para ação..."
                className="w-full h-28 rounded-xl border border-movify-border px-3 py-2 text-sm text-movify-dark placeholder:text-movify-muted resize-none focus:outline-none focus:ring-2 focus:ring-movify-dark"
                autoFocus
              />
              <div className="flex gap-2 mt-4">
                <button
                  onClick={() => { setShowRejectModal(false); setRejectComment(""); setPendingReject(null); }}
                  className="flex-1 h-10 rounded-lg border border-movify-border text-sm font-medium text-movify-gray hover:bg-movify-cream transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleRejectConfirm}
                  disabled={rejectComment.trim().length < 10 || submitting}
                  className="flex-1 h-10 rounded-lg bg-movify-dark text-movify-white text-sm font-medium hover:bg-movify-charcoal transition-colors disabled:opacity-50"
                >
                  Enviar feedback
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
