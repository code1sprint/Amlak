"use client";

/**
 * AMLAK CRM — Archive Page
 * ------------------------
 * A document/file archive with category tabs, search, tag filtering,
 * simulated upload, preview, rename and delete.
 */

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  DownloadIcon,
  EyeIcon,
  FileTextIcon,
  FolderArchiveIcon,
  ImageIcon,
  PencilIcon,
  SearchIcon,
  Trash2Icon,
  UploadIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  ARCHIVE_CATEGORY_COLORS,
  ARCHIVE_CATEGORY_LABELS,
  ArchiveCategory,
} from "@/constants";
import type { ArchiveItem } from "@/types";
import { useArchiveStore } from "@/store/archive-store";
import {
  ConfirmDialog,
  EmptyState,
  PageHeader,
  SearchBar,
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  type Breadcrumb,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatDate, formatFileSize } from "@/utils/format";

const CATEGORY_TABS: { value: ArchiveCategory | "ALL"; label: string }[] = [
  { value: "ALL", label: "همه" },
  ...Object.values(ArchiveCategory).map((c) => ({
    value: c,
    label: ARCHIVE_CATEGORY_LABELS[c],
  })),
];

/** Pick an icon based on the archive category / file type. */
function CategoryIcon({ category }: { category: ArchiveCategory }) {
  const cls = "h-5 w-5";
  if (category === ArchiveCategory.IMAGE) return <ImageIcon className={cls} />;
  return <FileTextIcon className={cls} />;
}

export default function ArchivePage() {
  const {
    items,
    loading,
    search,
    activeCategory,
    activeTag,
    fetchArchive,
    setSearch,
    setCategory,
    setTag,
    uploadItem,
    renameItem,
    deleteItem,
  } = useArchiveStore();

  // Upload simulation
  const [uploading, setUploading] = React.useState(false);
  const [uploadProgress, setUploadProgress] = React.useState(0);

  // Preview
  const [previewItem, setPreviewItem] = React.useState<ArchiveItem | null>(null);

  // Rename
  const [renameTarget, setRenameTarget] = React.useState<ArchiveItem | null>(null);
  const [renameValue, setRenameValue] = React.useState("");

  // Delete
  const [deleteTarget, setDeleteTarget] = React.useState<ArchiveItem | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  React.useEffect(() => {
    fetchArchive();
  }, [fetchArchive]);

  // Collect all unique tags across items.
  const allTags = React.useMemo(() => {
    const set = new Set<string>();
    items.forEach((it) => it.tags.forEach((t) => set.add(t)));
    return Array.from(set);
  }, [items]);

  // Filtered list.
  const filtered = React.useMemo(() => {
    const term = search.trim().toLowerCase();
    return items
      .filter((it) => activeCategory === "ALL" || it.category === activeCategory)
      .filter((it) => !activeTag || it.tags.includes(activeTag))
      .filter(
        (it) =>
          !term ||
          it.name.toLowerCase().includes(term) ||
          it.tags.some((t) => t.toLowerCase().includes(term)),
      )
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
  }, [items, search, activeCategory, activeTag]);

  // Counts per category.
  const counts = React.useMemo(() => {
    const map: Record<string, number> = { ALL: items.length };
    Object.values(ArchiveCategory).forEach((c) => {
      map[c] = items.filter((it) => it.category === c).length;
    });
    return map;
  }, [items]);

  async function handleUpload() {
    setUploading(true);
    setUploadProgress(0);
    // Simulate progress.
    for (let p = 10; p <= 100; p += 20) {
      setUploadProgress(p);
      // eslint-disable-next-line no-await-in-loop
      await new Promise((r) => setTimeout(r, 180));
    }
    const fakeNames = [
      "سند جدید آپلود شده.pdf",
      "تصویر ملک جدید.jpg",
      "قرارداد نمونه.docx",
    ];
    try {
      await uploadItem({
        name: fakeNames[Math.floor(Math.random() * fakeNames.length)],
        category: ArchiveCategory.DOCUMENT,
        tags: ["آپلود شده"],
        size: Math.floor(Math.random() * 3_000_000) + 200_000,
        fileType: "pdf",
        uploadedBy: "u-002",
      });
      toast.success("فایل با موفقیت آپلود شد");
    } catch {
      toast.error("آپلود فایل ناموفق بود");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  }

  function openRename(item: ArchiveItem) {
    setRenameTarget(item);
    setRenameValue(item.name);
  }

  async function confirmRename() {
    if (!renameTarget) return;
    try {
      await renameItem(renameTarget.id, renameValue.trim() || renameTarget.name);
      toast.success("فایل تغییر نام داده شد");
      setRenameTarget(null);
    } catch {
      toast.error("تغییر نام ناموفق بود");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteItem(deleteTarget.id);
      toast.success("فایل حذف شد");
      setDeleteTarget(null);
    } catch {
      toast.error("حذف ناموفق بود");
    } finally {
      setDeleting(false);
    }
  }

  const breadcrumbs: Breadcrumb[] = [
    { label: "داشبورد", href: "/dashboard" },
    { label: "آرشیو" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="آرشیو"
        description="مدیریت اسناد، قراردادها، تصاویر و مدارک"
        breadcrumbs={breadcrumbs}
        actions={
          <Button onClick={handleUpload} disabled={uploading}>
            <UploadIcon className="h-4 w-4" />
            {uploading ? "در حال آپلود..." : "آپلود فایل"}
          </Button>
        }
      />

      {/* Upload progress bar */}
      <AnimatePresence>
        {uploading && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="rounded-xl border bg-card p-4">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-medium">در حال آپلود فایل...</span>
                <span className="text-muted-foreground">{uploadProgress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <motion.div
                  className="h-full rounded-full bg-primary"
                  animate={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Category tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setCategory(tab.value)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              activeCategory === tab.value
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/70"
            }`}
          >
            {tab.label}
            <span className="rounded-full bg-black/10 px-1.5 text-xs">
              {counts[tab.value] ?? 0}
            </span>
          </button>
        ))}
      </div>

      {/* Search + tags */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="w-full lg:max-w-md">
          <SearchBar
            value={search}
            onChange={setSearch}
            onDebouncedChange={setSearch}
            placeholder="جستجو در فایل‌ها و تگ‌ها..."
          />
        </div>
        {allTags.length > 0 && (
          <ScrollArea className="w-full lg:w-auto">
            <div className="flex flex-wrap gap-1.5 pb-1">
              {allTags.slice(0, 12).map((tag) => (
                <button
                  key={tag}
                  onClick={() => setTag(activeTag === tag ? null : tag)}
                  className={`rounded-md px-2.5 py-1 text-xs transition-colors ${
                    activeTag === tag
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-muted/70"
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>
          </ScrollArea>
        )}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-xl border bg-muted/50"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FolderArchiveIcon}
          title="فایلی یافت نشد"
          description="هیچ فایلی با این فیلترها وجود ندارد. فایل جدیدی آپلود کنید."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {filtered.map((item) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.2 }}
                className="group flex flex-col rounded-xl border bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="mb-3 flex items-start justify-between">
                  {item.category === ArchiveCategory.IMAGE && item.url ? (
                    <div className="h-11 w-11 overflow-hidden rounded-lg bg-muted">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.url}
                        alt={item.name}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  ) : (
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-muted">
                      <CategoryIcon category={item.category} />
                    </div>
                  )}
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${ARCHIVE_CATEGORY_COLORS[item.category]}`}
                  >
                    {ARCHIVE_CATEGORY_LABELS[item.category]}
                  </span>
                </div>

                <h3
                  className="line-clamp-2 cursor-pointer text-sm font-semibold hover:text-primary"
                  onClick={() => setPreviewItem(item)}
                  title={item.name}
                >
                  {item.name}
                </h3>

                <div className="mt-1 text-xs text-muted-foreground">
                  {formatFileSize(item.size)} · {item.fileType.toUpperCase()}
                </div>

                {item.tags.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {item.tags.slice(0, 3).map((tag) => (
                      <Badge key={tag} variant="secondary" className="text-[10px]">
                        #{tag}
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="mt-3 text-[11px] text-muted-foreground">
                  {formatDate(item.createdAt)}
                </div>

                {/* Actions */}
                <div className="mt-3 flex items-center gap-1 border-t pt-3 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-10 md:size-8"
                    onClick={() => setPreviewItem(item)}
                    aria-label="پیش‌نمایش"
                  >
                    <EyeIcon className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-10 md:size-8"
                    onClick={() => {
                      toast.success("دانلود فایل شبیه‌سازی شد");
                    }}
                    aria-label="دانلود"
                  >
                    <DownloadIcon className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-10 md:size-8"
                    onClick={() => openRename(item)}
                    aria-label="تغییر نام"
                  >
                    <PencilIcon className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="ms-auto size-10 text-destructive hover:text-destructive/80 md:size-8"
                    onClick={() => setDeleteTarget(item)}
                    aria-label="حذف"
                  >
                    <Trash2Icon className="h-4 w-4" />
                  </Button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Preview dialog */}
      <ResponsiveDialog open={!!previewItem} onOpenChange={(o) => !o && setPreviewItem(null)}>
        <ResponsiveDialogContent className="sm:max-w-lg">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>پیش‌نمایش فایل</ResponsiveDialogTitle>
          </ResponsiveDialogHeader>
          {previewItem && (
            <div className="max-h-[min(54vh,calc(100dvh-13.5rem))] space-y-4 overflow-y-auto pr-1">
              <div className="flex h-40 items-center justify-center overflow-hidden rounded-lg bg-muted">
                {previewItem.category === ArchiveCategory.IMAGE &&
                previewItem.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewItem.url}
                    alt={previewItem.name}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <CategoryIcon category={previewItem.category} />
                    <span className="text-xs">
                      {previewItem.fileType.toUpperCase()} Preview
                    </span>
                  </div>
                )}
              </div>
              <div className="space-y-2 text-sm">
                <div className="font-semibold">{previewItem.name}</div>
                <Row label="دسته" value={ARCHIVE_CATEGORY_LABELS[previewItem.category]} />
                <Row label="نوع" value={previewItem.fileType.toUpperCase()} />
                <Row label="حجم" value={formatFileSize(previewItem.size)} />
                <Row label="تاریخ" value={formatDate(previewItem.createdAt)} />
                {previewItem.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {previewItem.tags.map((t) => (
                      <Badge key={t} variant="secondary" className="text-[10px]">
                        #{t}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
          <ResponsiveDialogFooter>
            <Button
              variant="outline"
              onClick={() => toast.success("دانلود شبیه‌سازی شد")}
            >
              <DownloadIcon className="h-4 w-4" />
              دانلود
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      {/* Rename dialog */}
      <ResponsiveDialog
        open={!!renameTarget}
        onOpenChange={(o) => !o && setRenameTarget(null)}
      >
        <ResponsiveDialogContent className="sm:max-w-md">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>تغییر نام فایل</ResponsiveDialogTitle>
          </ResponsiveDialogHeader>
          <div className="space-y-2">
            <Label htmlFor="rename-input">نام جدید</Label>
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="rename-input"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
              />
            </div>
          </div>
          <ResponsiveDialogFooter>
            <Button variant="outline" onClick={() => setRenameTarget(null)}>
              انصراف
            </Button>
            <Button onClick={confirmRename}>ذخیره</Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
        title="حذف فایل"
        description={`آیا از حذف «${deleteTarget?.name}» مطمئن هستید؟ این عملیات قابل بازگشت نیست.`}
        confirmText="حذف"
        variant="danger"
      />
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
