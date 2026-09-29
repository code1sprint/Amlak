"use client";

/**
 * AMLAK CRM — Customer Notes
 * --------------------------
 * Notes panel for a single customer. Reads and writes through the note
 * service directly (there is no dedicated note store). Author display names
 * are resolved from the user store.
 */

import * as React from "react";
import { motion } from "framer-motion";
import { Loader2Icon, MessageSquareTextIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";

import type { Note, User } from "@/types";
import * as noteService from "@/services/note-service";
import { useUserStore } from "@/store/user-store";
import { ConfirmDialog, EmptyState, ListSkeleton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { formatRelativeTime, getInitials } from "@/utils/format";

export interface CustomerNotesProps {
  customerId: string;
}

export function CustomerNotes({ customerId }: CustomerNotesProps) {
  const users = useUserStore((s) => s.assignees);
  const currentUser = useUserStore((s) => s.currentUser);
  const userById = React.useMemo(() => {
    const map = new Map<string, User>();
    users.forEach((u) => map.set(u.id, u));
    return map;
  }, [users]);

  const [notes, setNotes] = React.useState<Note[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [draft, setDraft] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [pendingDelete, setPendingDelete] = React.useState<Note | null>(null);

  const loadNotes = React.useCallback(async () => {
    setLoading(true);
    try {
      const result = await noteService.getNotesByCustomer(customerId);
      setNotes(result);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "بارگذاری یادداشت‌ها ناموفق بود",
      );
    } finally {
      setLoading(false);
    }
  }, [customerId]);

  React.useEffect(() => {
    void loadNotes();
  }, [loadNotes]);

  const handleAdd = async () => {
    const content = draft.trim();
    if (!content) return;
    setSaving(true);
    try {
      const created = await noteService.createNote({
        customerId,
        content,
        authorId: currentUser?.id ?? "u-001",
      });
      setNotes((prev) => [created, ...prev]);
      setDraft("");
      toast.success("یادداشت افزوده شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "افزودن یادداشت ناموفق بود");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    const target = pendingDelete;
    setPendingDelete(null);
    if (!target) return;
    // Optimistic removal
    const snapshot = notes;
    setNotes((prev) => prev.filter((n) => n.id !== target.id));
    try {
      await noteService.deleteNote(target.id);
      toast.success("یادداشت حذف شد");
    } catch (err) {
      setNotes(snapshot);
      toast.error(
        err instanceof Error ? err.message : "حذف یادداشت ناموفق بود",
      );
    }
  };

  return (
    <div className="space-y-4">
      {/* Add note */}
      <div className="space-y-2 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
        <Textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={3}
          placeholder="یادداشتی درباره این مشتری بنویسید…"
        />
        <div className="flex justify-end">
          <Button type="button" onClick={handleAdd} disabled={saving || !draft.trim()}>
            {saving ? <Loader2Icon className="animate-spin" /> : null}
            افزودن یادداشت
          </Button>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <ListSkeleton items={3} />
      ) : notes.length === 0 ? (
        <EmptyState
          icon={MessageSquareTextIcon}
          title="هنوز یادداشتی وجود ندارد"
          description="یادداشت‌هایی که اینجا ثبت می‌کنید برای تیم شما قابل مشاهده هستند."
        />
      ) : (
        <ul className="space-y-3">
          {notes.map((note) => {
            const author = userById.get(note.authorId);
            const authorName = author?.name ?? "ناشناس";
            return (
              <motion.li
                key={note.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="flex gap-3 rounded-xl bg-muted/40 p-3"
              >
                <Avatar size="sm">
                  <AvatarFallback>{getInitials(authorName) || "?"}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-foreground">
                      {authorName}
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        {formatRelativeTime(note.createdAt)}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label="حذف یادداشت"
                        onClick={() => setPendingDelete(note)}
                      >
                        <Trash2Icon className="text-muted-foreground" />
                      </Button>
                    </div>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                    {note.content}
                  </p>
                </div>
              </motion.li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        variant="danger"
        title="حذف یادداشت؟"
        description="این یادداشت برای همیشه حذف خواهد شد."
        confirmText="حذف"
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
