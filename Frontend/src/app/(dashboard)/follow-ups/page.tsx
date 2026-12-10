"use client";

/**
 * AMLAK CRM — Follow-Ups Page
 * ---------------------------
 * The Follow-Up Management module. A tabbed screen with:
 *  1. Upcoming workbench (Overdue | Today | Tomorrow + later strip)
 *  2. Completed activities (filterable by type)
 *  3. Calendar view (custom monthly grid + day detail panel)
 *  4. All activities (DataTable with type/status/consultant/date filters)
 *
 * Plus stat cards (today / pending / completed this week / overdue), create &
 * edit dialogs, delete confirmation, and a complete-with-outcome dialog
 * (result + optional next follow-up).
 */

/** Sentinel value used for the "All types" select option. */
const TYPE_SENTINEL = "__all__";

 import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import type { ColumnDef } from "@tanstack/react-table";
import {
  CalendarCheckIcon,
  CalendarDaysIcon,
  CheckCircle2Icon,
  CheckIcon,
  ListIcon,
  PencilIcon,
  PlusIcon,
  Settings2Icon,
  TimerIcon,
  Trash2Icon,
  TriangleAlertIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  ACTIVITY_STATUS_COLORS,
  ACTIVITY_STATUS_LABELS,
  ACTIVITY_TYPE_LABELS,
} from "@/constants";
import {
  ActivityStatus,
  ActivityType,
  PermissionAction,
  PermissionModule,
  type Activity,
  type Customer,
  type Lead,
  type User,
} from "@/types";
import { useActivityStore } from "@/store/activity-store";
import { useUserStore } from "@/store/user-store";
import { usePermissionStore } from "@/store/permission-store";
import * as customerService from "@/services/customer-service";
import * as leadService from "@/services/lead-service";
import * as propertyService from "@/services/property-service";
import * as smsService from "@/services/sms-service";
import { MySmsReport } from "@/modules/followups/my-sms-report";
import { formatLeadShortLabel } from "@/modules/followups/lead-link-utils";

import {
  DataTable,
  EmptyState,
  ListSkeleton,
  MetricCard,
  PageHeader,
  StatusBadge,
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DatePicker } from "@/components/ui/date-picker";
import { getInitials } from "@/utils/format";
import { cn } from "@/lib/utils";

import { ActivityCard } from "@/modules/followups/activity-card";
import { ActivityForm } from "@/modules/followups/activity-form";
import { AIWorkbenchPlanner } from "@/modules/followups/ai-workbench-planner";
import { CalendarView } from "@/modules/followups/calendar-view";
import { CompleteActivityDialog } from "@/modules/followups/complete-activity-dialog";
import { DayDetailPanel } from "@/modules/followups/day-detail-panel";
import { FollowUpConsultantGuide } from "@/modules/followups/follow-up-consultant-guide";
import { FollowUpCueBanner } from "@/modules/followups/follow-up-cue-banner";
import { FollowUpWorkbench } from "@/modules/followups/workbench-board";
import { activityColor, activityIcon } from "@/modules/followups/activity-visuals";
import type {
  AIPrioritizedActivityItem,
  AIWorkbenchPrioritizeResponse,
} from "@/services/activity-service";
import {
  formatScheduleLabel,
  groupWorkbenchColumns,
  isCompletedThisWeek,
  isOverdue,
  isScheduledToday,
} from "@/modules/followups/date-utils";
import { isoToLocalDateTime } from "@/modules/followups/activity-schema";

const AVATAR_TONES = [
  "badge-info",
  "badge-violet",
  "badge-success",
  "badge-warning",
  "badge-cyan",
];

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}

type FormMode = { open: boolean; activity: Activity | null; presetDate?: string };

export default function FollowUpsPage() {
  const activities = useActivityStore((s) => s.activities);
  const loading = useActivityStore((s) => s.loading);
  const fetchActivities = useActivityStore((s) => s.fetchActivities);
  const setFilterCustomer = useActivityStore((s) => s.setFilterCustomer);
  const createActivity = useActivityStore((s) => s.createActivity);
  const updateActivity = useActivityStore((s) => s.updateActivity);
  const deleteActivity = useActivityStore((s) => s.deleteActivity);

  const users = useUserStore((s) => s.assignees);
  const fetchUsers = useUserStore((s) => s.fetchAssignees);
  const currentUser = useUserStore((s) => s.currentUser);

  const fetchPermissions = usePermissionStore((s) => s.fetchPermissions);
  const setRole = usePermissionStore((s) => s.setRole);
  const hasPermission = usePermissionStore((s) => s.hasPermission);

  const [customers, setCustomers] = React.useState<Customer[]>([]);
  const [leads, setLeads] = React.useState<Lead[]>([]);
  const [formNestedBusy, setFormNestedBusy] = React.useState(false);
  const [aiPrioritization, setAiPrioritization] =
    React.useState<AIWorkbenchPrioritizeResponse | null>(null);

  const aiPriorityMap = React.useMemo(() => {
    const map = new Map<string, AIPrioritizedActivityItem>();
    if (aiPrioritization?.prioritizedActivities) {
      for (const item of aiPrioritization.prioritizedActivities) {
        map.set(item.activityId, item);
      }
    }
    return map;
  }, [aiPrioritization]);

  // --- Bootstrap -----------------------------------------------------------
  React.useEffect(() => {
    // Clear customer-scoped filter left over from the customer timeline.
    setFilterCustomer(null);
    void fetchUsers();
    void fetchPermissions();
    customerService
      .getCustomers({ page: 1, limit: 500, sortBy: "name", sortOrder: "asc" })
      .then((res) => setCustomers(res.data))
      .catch(() => setCustomers([]));
    leadService
      .getLeads({ page: 1, limit: 500, sortBy: "updatedAt", sortOrder: "desc" })
      .then((res) => setLeads(res.data))
      .catch(() => setLeads([]));
  }, [fetchUsers, fetchPermissions, setFilterCustomer]);

  React.useEffect(() => {
    if (currentUser) setRole(currentUser.role);
  }, [currentUser, setRole]);

  // --- Permissions ---------------------------------------------------------
  const canView = hasPermission(PermissionModule.ACTIVITIES, PermissionAction.VIEW);
  const canCreate = hasPermission(PermissionModule.ACTIVITIES, PermissionAction.CREATE);
  const canUpdate = hasPermission(PermissionModule.ACTIVITIES, PermissionAction.UPDATE);
  const canDelete = hasPermission(PermissionModule.ACTIVITIES, PermissionAction.DELETE);

  React.useEffect(() => {
    if (canView) void fetchActivities();
  }, [fetchActivities, canView]);

  // --- Lookup maps ---------------------------------------------------------
  const customerById = React.useMemo(() => {
    const map = new Map<string, Customer>();
    customers.forEach((c) => map.set(c.id, c));
    return map;
  }, [customers]);

  const userById = React.useMemo(() => {
    const map = new Map<string, User>();
    users.forEach((u) => map.set(u.id, u));
    return map;
  }, [users]);

  const leadLabelById = React.useMemo(() => {
    const map = new Map<string, string>();
    leads.forEach((l) => map.set(l.id, formatLeadShortLabel(l)));
    return map;
  }, [leads]);

  const linkedPropertyKey = React.useMemo(() => {
    const ids = new Set<string>();
    for (const a of activities) {
      if (a.propertyId) ids.add(a.propertyId);
    }
    return [...ids].join(",");
  }, [activities]);

  const fetchedPropertyLabels = useResolvedPropertyLabels(linkedPropertyKey);
  const propertyLabelById = linkedPropertyKey
    ? fetchedPropertyLabels
    : EMPTY_PROPERTY_LABELS;

  const now = React.useMemo(() => new Date(), []);

  // --- Stats ---------------------------------------------------------------
  const stats = React.useMemo(() => {
    let today = 0;
    let pending = 0;
    let completedWeek = 0;
    let overdue = 0;
    for (const a of activities) {
      if (isScheduledToday(a, now)) today++;
      if (a.status === ActivityStatus.PENDING) pending++;
      if (isCompletedThisWeek(a, now)) completedWeek++;
      if (isOverdue(a, now)) overdue++;
    }
    return { today, pending, completedWeek, overdue };
  }, [activities, now]);

  // --- Create / Edit dialog ------------------------------------------------
  const [formState, setFormState] = React.useState<FormMode>({
    open: false,
    activity: null,
  });
  const openCreate = () => setFormState({ open: true, activity: null });
  const openEdit = (activity: Activity) =>
    setFormState({ open: true, activity });
  const openCreateForDay = (date: Date) =>
    setFormState({
      open: true,
      activity: null,
      presetDate: isoToLocalDateTime(date.toISOString()),
    });
  const closeForm = () =>
    setFormState((s) => ({ ...s, open: false, activity: null, presetDate: undefined }));

  // Listen for create followup shortcut (Alt+F) or ?new=1 deep-link
  React.useEffect(() => {
    if (typeof window !== "undefined" && window.location.search.includes("new=1")) {
      queueMicrotask(() => {
        setFormState({ open: true, activity: null });
        window.history.replaceState({}, "", window.location.pathname);
      });
    }
    const onNewFollowup = () => setFormState({ open: true, activity: null });
    window.addEventListener("crm:new-followup", onNewFollowup);
    return () => window.removeEventListener("crm:new-followup", onNewFollowup);
  }, []);

  // --- Delete flow ---------------------------------------------------------
  const [deleteTarget, setDeleteTarget] = React.useState<Activity | null>(null);
  const handleConfirmDelete = async () => {
    const target = deleteTarget;
    setDeleteTarget(null);
    if (!target) return;
    try {
      try {
        await smsService.cancelAppointmentSms(target.id);
      } catch {
        // best-effort: activity may have no SMS reminders
      }
      await deleteActivity(target.id);
      toast.success("فعالیت حذف شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "حذف فعالیت ناموفق بود");
    }
  };

  // --- Complete-with-outcome dialog ----------------------------------------
  const [completeTarget, setCompleteTarget] = React.useState<Activity | null>(
    null,
  );

  const handleRequestComplete = (activity: Activity) => {
    setCompleteTarget(activity);
  };

  const handleCompleteSuccess = () => {
    setCompleteTarget(null);
    void fetchActivities();
  };

  // --- Derived lists -------------------------------------------------------
  // All pending work for «پیش‌رو»: includes overdue multi-day items so the
  // overdue metric matches what consultants see in the list.
  const upcoming = React.useMemo(
    () =>
      activities
        .filter((a) => a.status === ActivityStatus.PENDING)
        .sort(
          (a, b) =>
            new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
        ),
    [activities],
  );

  const workbench = React.useMemo(
    () => groupWorkbenchColumns(upcoming, now),
    [upcoming, now],
  );

  const [completedTypeFilter, setCompletedTypeFilter] =
    React.useState<string>(TYPE_SENTINEL);

  const completed = React.useMemo(() => {
    const list = activities
      .filter((a) => a.status === ActivityStatus.COMPLETED)
      .filter(
        (a) => completedTypeFilter === TYPE_SENTINEL || a.type === completedTypeFilter,
      )
      .sort(
        (a, b) =>
          new Date(b.completedAt ?? b.scheduledAt).getTime() -
          new Date(a.completedAt ?? a.scheduledAt).getTime(),
      );
    return list;
  }, [activities, completedTypeFilter]);

  // --- All-tab filters -----------------------------------------------------
  const [filterType, setFilterType] = React.useState<ActivityType | "ALL">("ALL");
  const [filterStatus, setFilterStatus] = React.useState<ActivityStatus | "ALL">("ALL");
  const [filterConsultant, setFilterConsultant] = React.useState<string>("ALL");
  const [filterFrom, setFilterFrom] = React.useState<string>("");
  const [filterTo, setFilterTo] = React.useState<string>("");

  const allFiltered = React.useMemo(() => {
    const fromTs = filterFrom ? new Date(filterFrom).getTime() : -Infinity;
    const toTs = filterTo ? new Date(filterTo).getTime() + 86_400_000 : Infinity;
    return activities
      .filter((a) => filterType === "ALL" || a.type === filterType)
      .filter((a) => filterStatus === "ALL" || a.status === filterStatus)
      .filter((a) => filterConsultant === "ALL" || a.consultantId === filterConsultant)
      .filter((a) => {
        const ts = new Date(a.scheduledAt).getTime();
        return ts >= fromTs && ts <= toTs;
      })
      .sort(
        (a, b) =>
          new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime(),
      );
  }, [activities, filterType, filterStatus, filterConsultant, filterFrom, filterTo]);

  const [allPage, setAllPage] = React.useState(0);
  const allPageSize = 8;
  const allPaged = React.useMemo(
    () => allFiltered.slice(allPage * allPageSize, allPage * allPageSize + allPageSize),
    [allFiltered, allPage],
  );

  // --- Calendar selected day ----------------------------------------------
  const [selectedDay, setSelectedDay] = React.useState<Date | null>(null);

  // --- Columns for the All tab --------------------------------------------
  const columns = React.useMemo<ColumnDef<Activity>[]>(
    () => [
      {
        accessorKey: "type",
        header: "نوع",
        size: 120,
        cell: ({ row }) => {
          const a = row.original;
          const Icon = activityIcon(a.type);
          return (
            <span className="inline-flex items-center gap-2">
              <span
                className={cn(
                  "flex size-7 items-center justify-center rounded-full",
                  activityColor(a.type),
                )}
              >
                <Icon className="size-3.5" />
              </span>
              {ACTIVITY_TYPE_LABELS[a.type]}
            </span>
          );
        },
      },
      {
        accessorKey: "title",
        header: "عنوان",
        size: 240,
        cell: ({ row }) => (
          <span className="font-medium text-foreground">{row.original.title}</span>
        ),
      },
      {
        accessorKey: "customerId",
        header: "مشتری",
        size: 160,
        cell: ({ row }) => {
          const c = customerById.get(row.original.customerId);
          return c ? (
            <Link
              href={`/customers/${c.id}`}
              className="text-foreground hover:underline"
            >
              {c.name}
            </Link>
          ) : (
            <span className="text-muted-foreground">—</span>
          );
        },
      },
      {
        accessorKey: "consultantId",
        header: "مشاور",
        size: 160,
        cell: ({ row }) => {
          const u = userById.get(row.original.consultantId);
          if (!u) return <span className="text-muted-foreground">—</span>;
          const tone = AVATAR_TONES[Math.abs(hashCode(u.id)) % AVATAR_TONES.length];
          return (
            <span className="inline-flex items-center gap-1.5">
              <span className={cn("flex size-6 items-center justify-center rounded-full text-[10px] font-semibold", tone)}>
                {getInitials(u.name) || "?"}
              </span>
              {u.name}
            </span>
          );
        },
      },
      {
        accessorKey: "scheduledAt",
        header: "زمان‌بندی",
        size: 180,
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {formatScheduleLabel(row.original.scheduledAt, now)}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "وضعیت",
        size: 130,
        cell: ({ row }) => (
          <StatusBadge
            status={row.original.status}
            label={ACTIVITY_STATUS_LABELS[row.original.status]}
            colorClassName={ACTIVITY_STATUS_COLORS[row.original.status]}
          />
        ),
      },
      {
        id: "actions",
        size: 140,
        header: () => (
          <span className="inline-flex items-center gap-1.5">
            <Settings2Icon className="size-3.5" />
            عملیات
          </span>
        ),
        cell: ({ row }) => {
          const a = row.original;
          return (
            <div className="flex items-center gap-1">
              {a.status !== ActivityStatus.COMPLETED && canUpdate ? (
                <Button
                  size="icon"
                  variant="outline"
                  aria-label="تکمیل فعالیت"
                  title="تکمیل فعالیت"
                  className="size-7 text-success hover:bg-success/10"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRequestComplete(a);
                  }}
                >
                  <CheckIcon className="size-4" />
                </Button>
              ) : null}
              {canUpdate ? (
                <Button
                  size="icon"
                  variant="outline"
                  aria-label="ویرایش فعالیت"
                  title="ویرایش فعالیت"
                  className="size-7"
                  onClick={(e) => {
                    e.stopPropagation();
                    openEdit(a);
                  }}
                >
                  <PencilIcon className="size-4" />
                </Button>
              ) : null}
              {canDelete ? (
                <Button
                  size="icon"
                  variant="outline"
                  aria-label="حذف فعالیت"
                  title="حذف فعالیت"
                  className="size-7 text-destructive hover:bg-destructive/10"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(a);
                  }}
                >
                  <Trash2Icon className="size-4" />
                </Button>
              ) : null}
            </div>
          );
        },
      },
    ],
    [customerById, userById, now, canUpdate, canDelete],
  );

  const pageActions = (
    <Button onClick={openCreate} disabled={!canCreate}>
      <PlusIcon className="size-4" />
      فعالیت جدید
    </Button>
  );

  const handleQuickReschedule = async (
    activityOrId: Activity | string,
    targetIso: string,
  ) => {
    const actId =
      typeof activityOrId === "string" ? activityOrId : activityOrId.id;
    const act = activities.find((a) => a.id === actId);
    if (!act) return;

    const prevScheduledAt = act.scheduledAt;
    try {
      await updateActivity(actId, { scheduledAt: targetIso });
      toast.success("زمان پیگیری با هوش مصنوعی تغییر یافت", {
        action: {
          label: "بازگردانی",
          onClick: () => {
            void updateActivity(actId, { scheduledAt: prevScheduledAt });
            toast.info("زمان پیگیری به حالت قبل بازگردانده شد");
          },
        },
      });
    } catch (err) {
      toast.error(
        err instanceof Error
          ? `خطا در تغییر زمان پیگیری: ${err.message}`
          : "تغییر زمان پیگیری ناموفق بود",
      );
    }
  };

  const renderActivityCard = (
    activity: Activity,
    index: number,
    compact?: boolean,
  ) => (
    <ActivityCard
      key={activity.id}
      activity={activity}
      customer={customerById.get(activity.customerId)}
      secondaryCustomer={
        activity.secondaryCustomerId
          ? customerById.get(activity.secondaryCustomerId)
          : undefined
      }
      consultant={
        activity.consultantId ? userById.get(activity.consultantId) : undefined
      }
      leadLabel={
        activity.leadId ? leadLabelById.get(activity.leadId) : undefined
      }
      propertyLabel={
        activity.propertyId
          ? propertyLabelById.get(activity.propertyId)
          : undefined
      }
      compact={compact}
      index={index}
      canComplete={canUpdate}
      canEdit={canUpdate}
      canDelete={canDelete}
      aiPriority={aiPriorityMap.get(activity.id)}
      onComplete={handleRequestComplete}
      onEdit={openEdit}
      onDelete={setDeleteTarget}
      onReschedule={handleQuickReschedule}
    />
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="پیگیری‌ها"
        description="میزکار روزانه: سررسید گذشته، امروز و فردا — به‌علاوه پیگیری‌های تکمیل‌شده و تقویم تیم."
        actions={pageActions}
      />

      <FollowUpConsultantGuide />

      <FollowUpCueBanner activities={activities} />

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard
          title="فعالیت‌های امروز"
          value={stats.today}
          icon={CalendarDaysIcon}
          color="blue"
        />
        <MetricCard
          title="پیگیری‌های در انتظار"
          value={stats.pending}
          icon={TimerIcon}
          color="amber"
        />
        <MetricCard
          title="تکمیل‌شده این هفته"
          value={stats.completedWeek}
          icon={CheckCircle2Icon}
          color="green"
        />
        <MetricCard
          title="سررسید گذشته"
          value={stats.overdue}
          icon={TriangleAlertIcon}
          color="red"
        />
      </div>

      <MySmsReport compact />

      <Tabs defaultValue="upcoming" className="w-full">
        <TabsList className="h-auto w-full flex-nowrap justify-start overflow-x-auto sm:w-fit">
          <TabsTrigger value="upcoming">
            <CalendarCheckIcon className="size-4" />
            پیش‌رو
          </TabsTrigger>
          <TabsTrigger value="completed">
            <CheckCircle2Icon className="size-4" />
            تکمیل‌شده
          </TabsTrigger>
          <TabsTrigger value="calendar">
            <CalendarDaysIcon className="size-4" />
            تقویم
          </TabsTrigger>
          <TabsTrigger value="all">
            <ListIcon className="size-4" />
            همه
          </TabsTrigger>
        </TabsList>

        {/* Upcoming */}
        <TabsContent value="upcoming" className="space-y-6 pt-4">
          <AIWorkbenchPlanner
            consultantId={currentUser?.id}
            onPrioritized={(data) => setAiPrioritization(data)}
            onRescheduleActivity={handleQuickReschedule}
          />

          {loading ? (
            <ListSkeleton items={4} />
          ) : upcoming.length === 0 ? (
            <EmptyState
              icon={CalendarCheckIcon}
              title="فعالیت پیش‌رویی وجود ندارد"
              description="همه چیز به‌روز است. یک پیگیری جدید زمان‌بندی کنید تا فرآیند فروش پویا بماند."
              action={
                canCreate ? (
                  <Button onClick={openCreate}>
                    <PlusIcon className="size-4" />
                    فعالیت جدید
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <FollowUpWorkbench
              columns={workbench}
              renderCard={renderActivityCard}
            />
          )}
        </TabsContent>

        {/* Completed */}
        <TabsContent value="completed" className="space-y-4 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-muted-foreground">نوع:</span>
            <Select
              value={completedTypeFilter}
              onValueChange={(v) => setCompletedTypeFilter(v ?? TYPE_SENTINEL)}
              items={[
                { value: TYPE_SENTINEL, label: "همه انواع" },
                ...Object.values(ActivityType).map((t) => ({
                  value: t,
                  label: ACTIVITY_TYPE_LABELS[t],
                })),
              ]}
            >
              <SelectTrigger className="w-44" aria-label="فیلتر تکمیل‌شده‌ها بر اساس نوع">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TYPE_SENTINEL}>همه انواع</SelectItem>
                {Object.values(ActivityType).map((t) => (
                  <SelectItem key={t} value={t}>
                    {ACTIVITY_TYPE_LABELS[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {loading ? (
            <ListSkeleton items={4} />
          ) : completed.length === 0 ? (
            <EmptyState
              icon={CheckCircle2Icon}
              title="فعالیت تکمیل‌شده‌ای وجود ندارد"
              description="پیگیری‌های تکمیل‌شده پس از علامت‌گذاری فعالیت‌ها به‌عنوان انجام‌شده، اینجا نمایش داده می‌شوند."
            />
          ) : (
            <div className="space-y-3">
              {completed.map((a, i) => renderActivityCard(a, i))}
            </div>
          )}
        </TabsContent>

        {/* Calendar */}
        <TabsContent value="calendar" className="pt-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="lg:col-span-2"
            >
              <CalendarView
                activities={activities}
                selectedDate={selectedDay}
                onSelectDay={(d) => setSelectedDay(d)}
              />
            </motion.div>
            <div className="lg:col-span-1">
              <DayDetailPanel
                date={selectedDay}
                activities={activities}
                customers={customers}
                consultants={users}
                leadLabelById={leadLabelById}
                propertyLabelById={propertyLabelById}
                canComplete={canUpdate}
                canEdit={canUpdate}
                canDelete={canDelete}
                canCreate={canCreate}
                onComplete={handleRequestComplete}
                onEdit={openEdit}
                onDelete={setDeleteTarget}
                onAddForDay={openCreateForDay}
                onClose={selectedDay ? () => setSelectedDay(null) : undefined}
              />
            </div>
          </div>
        </TabsContent>

        {/* All */}
        <TabsContent value="all" className="space-y-4 pt-4">
          <div className="flex flex-wrap items-end gap-3 rounded-xl bg-card p-3 ring-1 ring-foreground/10">
            <FilterSelect
              label="نوع"
              value={filterType}
              onChange={(v) => setFilterType(v as ActivityType | "ALL")}
              options={[
                { value: "ALL", label: "همه انواع" },
                ...Object.values(ActivityType).map((t) => ({
                  value: t,
                  label: ACTIVITY_TYPE_LABELS[t],
                })),
              ]}
            />
            <FilterSelect
              label="وضعیت"
              value={filterStatus}
              onChange={(v) => setFilterStatus(v as ActivityStatus | "ALL")}
              options={[
                { value: "ALL", label: "همه وضعیت‌ها" },
                ...Object.values(ActivityStatus).map((s) => ({
                  value: s,
                  label: ACTIVITY_STATUS_LABELS[s],
                })),
              ]}
            />
            <FilterSelect
              label="مشاور"
              value={filterConsultant}
              onChange={(v) => setFilterConsultant(v as string)}
              options={[
                { value: "ALL", label: "همه مشاوران" },
                ...users.map((u) => ({ value: u.id, label: u.name })),
              ]}
            />
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">از تاریخ</label>
              <DatePicker
                value={filterFrom ? new Date(filterFrom) : undefined}
                onChange={(date) => {
                  setFilterFrom(date.toISOString().slice(0, 10));
                  setAllPage(0);
                }}
                className="md:h-9"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">تا تاریخ</label>
              <DatePicker
                value={filterTo ? new Date(filterTo) : undefined}
                onChange={(date) => {
                  setFilterTo(date.toISOString().slice(0, 10));
                  setAllPage(0);
                }}
                className="md:h-9"
              />
            </div>
          </div>

          <DataTable
            columns={columns}
            data={allPaged}
            loading={loading}
            pagination={{
              pageIndex: allPage,
              pageSize: allPageSize,
              total: allFiltered.length,
              pageCount: Math.max(Math.ceil(allFiltered.length / allPageSize), 1),
            }}
            onPaginationChange={(pageIndex) => setAllPage(pageIndex)}
            emptyStateProps={{
              icon: ListIcon,
              title: "فعالیتی یافت نشد",
              description: "فیلترها را تغییر دهید تا نتایج بیشتری ببینید.",
            }}
            renderMobileCard={(activity) => renderActivityCard(activity, 0, false)}
          />
        </TabsContent>
      </Tabs>

      {/* Create / Edit dialog */}
      <ResponsiveDialog
        open={formState.open}
        onOpenChange={(o) => {
          // Nested SMS / customer dialogs must not dismiss the activity form.
          if (!o && !formNestedBusy) closeForm();
        }}
      >
        <ResponsiveDialogContent
          className="flex max-h-[min(76vh,calc(100dvh-7.5rem))] flex-col gap-3 overflow-hidden p-4 sm:max-w-lg"
          // Keep the create dialog mounted while nested SMS confirm may be open.
        >
          <ResponsiveDialogHeader className="shrink-0">
            <ResponsiveDialogTitle>
              {formState.activity ? "ویرایش فعالیت" : "فعالیت جدید"}
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              {formState.activity
                ? "جزئیات پیگیری را در زیر به‌روزرسانی کنید."
                : "فعالیت پیگیری جدید زمان‌بندی کنید. برای تماس، جلسه و بازدید پس از تأیید پیامک، تأیید فوری و یادآوری یک‌ساعته ارسال می‌شود."}
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pe-1">
            <ActivityForm
              activity={formState.activity ?? undefined}
              customers={customers}
              consultants={users}
              defaultScheduledAt={formState.presetDate}
              onCustomersChange={setCustomers}
              onNestedUiChange={setFormNestedBusy}
              onSuccess={() => {
                setFormNestedBusy(false);
                closeForm();
              }}
            />
          </div>
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      {/* Complete with outcome */}
      <CompleteActivityDialog
        open={Boolean(completeTarget)}
        activity={completeTarget}
        onOpenChange={(open) => {
          if (!open) setCompleteTarget(null);
        }}
        onComplete={updateActivity}
        onCreateNext={createActivity}
        onSuccess={handleCompleteSuccess}
      />

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        variant="danger"
        title="حذف فعالیت؟"
        description={
          deleteTarget
            ? `«${deleteTarget.title}» برای همیشه حذف خواهد شد.`
            : undefined
        }
        confirmText="حذف"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * Small helper components local to this page
 * -------------------------------------------------------------------------- */

const EMPTY_PROPERTY_LABELS = new Map<string, string>();

function useResolvedPropertyLabels(linkedPropertyKey: string) {
  const [labels, setLabels] = React.useState<Map<string, string>>(
    () => new Map(),
  );

  React.useEffect(() => {
    if (!linkedPropertyKey) return;
    let cancelled = false;
    const ids = linkedPropertyKey.split(",").slice(0, 40);
    void Promise.all(ids.map((id) => propertyService.getPropertyById(id)))
      .then((rows) => {
        if (cancelled) return;
        const map = new Map<string, string>();
        for (const p of rows) {
          if (!p) continue;
          const label =
            p.title?.trim() ||
            p.address?.trim() ||
            p.fullAddress?.trim() ||
            [p.district, p.city].filter(Boolean).join("، ");
          if (label) map.set(p.id, label);
        }
        setLabels(map);
      })
      .catch(() => {
        if (!cancelled) setLabels(new Map());
      });
    return () => {
      cancelled = true;
    };
  }, [linkedPropertyKey]);

  return labels;
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      <Select value={value} onValueChange={(v) => onChange(v ?? "ALL")} items={options}>
        <SelectTrigger className="w-44" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
