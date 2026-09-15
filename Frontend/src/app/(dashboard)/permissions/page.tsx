"use client";

/**
 * AMLAK CRM — Permissions Page
 * Role-based permission matrix backed by the Go API.
 * Only SUPER_ADMIN can mutate; toggles persist immediately.
 */

import * as React from "react";
import { motion } from "framer-motion";
import { RotateCcwIcon, ShieldCheckIcon } from "lucide-react";
import { toast } from "sonner";

import {
  PERMISSION_ACTION_LABELS,
  PERMISSION_MODULE_LABELS,
  ROLE_DESCRIPTIONS,
  USER_ROLE_LABELS,
  PermissionAction,
  PermissionModule,
  UserRole,
} from "@/constants";
import { usePermissionStore } from "@/store/permission-store";
import { PageHeader, type Breadcrumb } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ApiError } from "@/services/http-client";

const ROLES = Object.values(UserRole);
const MODULES = Object.values(PermissionModule);
const ACTIONS = Object.values(PermissionAction);
const TOTAL_COUNT = MODULES.length * ACTIONS.length;

const EMPTY_ACTIONS: PermissionAction[] = [];

type TogglePermission = (
  role: UserRole,
  module: PermissionModule,
  action: PermissionAction,
  enabled: boolean,
) => void | Promise<void>;

export default function PermissionsPage() {
  const loading = usePermissionStore((s) => s.loading);
  const fetchAllPermissions = usePermissionStore((s) => s.fetchAllPermissions);
  const togglePermission = usePermissionStore((s) => s.togglePermission);
  const resetRolePermissions = usePermissionStore((s) => s.resetRolePermissions);

  const [selectedRole, setSelectedRole] = React.useState<UserRole>(
    UserRole.MANAGER,
  );

  React.useEffect(() => {
    void fetchAllPermissions();
  }, [fetchAllPermissions]);

  const isSuperAdminRole = selectedRole === UserRole.SUPER_ADMIN;
  const editsLocked = isSuperAdminRole;

  async function handleReset() {
    if (isSuperAdminRole) {
      toast.error("مجوزهای مدیر ارشد قابل تغییر نیست");
      return;
    }
    try {
      await resetRolePermissions(selectedRole);
      toast.success("مجوزها بازنشانی شد");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "بازنشانی ناموفق بود",
      );
    }
  }

  const handleToggle = React.useCallback<TogglePermission>(
    async (role, module, action, enabled) => {
      try {
        await togglePermission(role, module, action, enabled);
        toast.success("مجوز به‌روزرسانی شد");
      } catch (err) {
        toast.error(
          err instanceof ApiError ? err.message : "به‌روزرسانی مجوز ناموفق بود",
        );
      }
    },
    [togglePermission],
  );

  const breadcrumbs: Breadcrumb[] = [
    { label: "داشبورد", href: "/dashboard" },
    { label: "مجوزها" },
  ];

  return (
    <div className="space-y-4 p-3 sm:space-y-6 sm:p-4 md:p-6">
      <PageHeader
        title="مدیریت مجوزها"
        description="کنترل دسترسی نقش‌ها به ماژول‌ها و عملیات‌های مختلف"
        breadcrumbs={breadcrumbs}
        actions={
          <Button
            variant="outline"
            className="w-full sm:w-auto"
            onClick={() => void handleReset()}
            disabled={editsLocked}
          >
            <RotateCcwIcon className="h-4 w-4" />
            بازنشانی
          </Button>
        }
      />

      <div className="-mx-3 overflow-x-auto px-3 sm:mx-0 sm:overflow-visible sm:px-0">
        <div className="flex w-max min-w-full gap-2 sm:w-auto sm:flex-wrap">
          {ROLES.map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => setSelectedRole(role)}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors sm:px-4",
                selectedRole === role
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/70",
              )}
            >
              <ShieldCheckIcon className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap">{USER_ROLE_LABELS[role]}</span>
            </button>
          ))}
        </div>
      </div>

      <PermissionSummary role={selectedRole} />

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: MODULES.length }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-xl bg-muted/50 xl:h-12"
            />
          ))}
        </div>
      ) : (
        <>
          {/* Card layout: mobile / tablet / compact laptop */}
          <div className="space-y-3 xl:hidden">
            {MODULES.map((module, idx) => (
              <ModulePermissionCard
                key={module}
                module={module}
                role={selectedRole}
                locked={editsLocked}
                forceAll={isSuperAdminRole}
                index={idx}
                onToggle={handleToggle}
              />
            ))}
          </div>

          {/* Table matrix: wide screens */}
          <Card className="hidden overflow-hidden p-0 xl:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <MatrixHeader />
                <tbody>
                  {MODULES.map((module, idx) => (
                    <PermissionRow
                      key={module}
                      module={module}
                      role={selectedRole}
                      locked={editsLocked}
                      forceAll={isSuperAdminRole}
                      index={idx}
                      onToggle={handleToggle}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {isSuperAdminRole ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col gap-2 rounded-lg bg-warning/10 p-3 text-sm text-warning sm:flex-row sm:items-center"
        >
          <Badge variant="secondary" className="w-fit shrink-0">
            توجه
          </Badge>
          <span>
            مدیر ارشد همواره دسترسی کامل دارد و مجوزهای آن غیرقابل تغییر است.
          </span>
        </motion.div>
      ) : null}
    </div>
  );
}

function PermissionSummary({ role }: { role: UserRole }) {
  const permissions = usePermissionStore((s) => s.permissions);
  const isSuperAdmin = role === UserRole.SUPER_ADMIN;

  const enabledCount = React.useMemo(() => {
    if (isSuperAdmin) return TOTAL_COUNT;
    return MODULES.reduce((sum, module) => {
      const grant = permissions.find(
        (p) => p.role === role && p.module === module,
      );
      return sum + ACTIONS.filter((a) => grant?.actions.includes(a)).length;
    }, 0);
  }, [permissions, role, isSuperAdmin]);

  return (
    <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="min-w-0">
        <h3 className="text-base font-semibold sm:text-lg">
          نقش: {USER_ROLE_LABELS[role]}
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          {ROLE_DESCRIPTIONS[role]}
        </p>
      </div>
      <div className="flex items-center gap-3 self-end sm:self-auto">
        <div className="text-right">
          <div className="text-xl font-bold sm:text-2xl">{enabledCount}</div>
          <div className="text-xs text-muted-foreground">
            از {TOTAL_COUNT} مجوز فعال
          </div>
        </div>
        <div className="h-10 w-10 shrink-0 rounded-full bg-primary/10 p-1 sm:h-12 sm:w-12">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{
              clipPath: `inset(${100 - (enabledCount / TOTAL_COUNT) * 100}% 0 0 0)`,
            }}
          />
        </div>
      </div>
    </Card>
  );
}

const MatrixHeader = React.memo(function MatrixHeader() {
  return (
    <thead>
      <tr className="border-b bg-muted/40">
        <th className="sticky right-0 bg-muted/40 px-4 py-3 text-right font-semibold">
          ماژول
        </th>
        {ACTIONS.map((action) => (
          <th key={action} className="px-2 py-3 text-center font-semibold">
            {PERMISSION_ACTION_LABELS[action]}
          </th>
        ))}
      </tr>
    </thead>
  );
});

interface PermissionRowProps {
  module: PermissionModule;
  role: UserRole;
  locked: boolean;
  forceAll: boolean;
  index: number;
  onToggle: TogglePermission;
}

function useModuleActions(
  role: UserRole,
  module: PermissionModule,
): PermissionAction[] {
  return usePermissionStore(
    React.useCallback(
      (s) =>
        s.permissions.find((p) => p.role === role && p.module === module)
          ?.actions ?? EMPTY_ACTIONS,
      [role, module],
    ),
  );
}

const PermissionRow = React.memo(function PermissionRow({
  module,
  role,
  locked,
  forceAll,
  index,
  onToggle,
}: PermissionRowProps) {
  const actions = useModuleActions(role, module);

  const handleActionToggle = React.useCallback(
    (action: PermissionAction, checked: boolean) =>
      onToggle(role, module, action, checked),
    [onToggle, role, module],
  );

  return (
    <tr
      className={cn(
        "border-b last:border-0",
        index % 2 === 1 && "bg-muted/20",
      )}
    >
      <td className="sticky right-0 bg-background px-4 py-3 font-medium">
        {PERMISSION_MODULE_LABELS[module]}
      </td>
      {ACTIONS.map((action) => {
        const enabled = forceAll || actions.includes(action);
        return (
          <td key={action} className="px-2 py-3 text-center">
            <div className="flex justify-center">
              <Switch
                checked={enabled}
                onCheckedChange={(checked) =>
                  handleActionToggle(action, checked)
                }
                disabled={locked}
              />
            </div>
          </td>
        );
      })}
    </tr>
  );
});

const ModulePermissionCard = React.memo(function ModulePermissionCard({
  module,
  role,
  locked,
  forceAll,
  index,
  onToggle,
}: PermissionRowProps) {
  const actions = useModuleActions(role, module);

  const handleActionToggle = React.useCallback(
    (action: PermissionAction, checked: boolean) =>
      onToggle(role, module, action, checked),
    [onToggle, role, module],
  );

  const enabledCount = forceAll
    ? ACTIONS.length
    : ACTIONS.filter((a) => actions.includes(a)).length;

  return (
    <Card
      className={cn(
        "gap-0 overflow-hidden p-0",
        index % 2 === 1 && "bg-muted/10",
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b bg-muted/30 px-4 py-3">
        <h4 className="min-w-0 truncate font-semibold">
          {PERMISSION_MODULE_LABELS[module]}
        </h4>
        <span className="shrink-0 text-xs text-muted-foreground">
          {enabledCount}/{ACTIONS.length}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-1 p-2 sm:grid-cols-2 md:grid-cols-3">
        {ACTIONS.map((action) => {
          const enabled = forceAll || actions.includes(action);
          const switchId = `perm-${role}-${module}-${action}`;
          return (
            <label
              key={action}
              htmlFor={switchId}
              className={cn(
                "flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 transition-colors",
                "hover:bg-muted/50",
                locked && "cursor-not-allowed opacity-70",
              )}
            >
              <span className="text-sm text-foreground">
                {PERMISSION_ACTION_LABELS[action]}
              </span>
              <Switch
                id={switchId}
                checked={enabled}
                onCheckedChange={(checked) =>
                  handleActionToggle(action, checked)
                }
                disabled={locked}
              />
            </label>
          );
        })}
      </div>
    </Card>
  );
});
