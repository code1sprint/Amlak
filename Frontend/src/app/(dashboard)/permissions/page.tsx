"use client";

/**
 * AMLAK CRM — Permissions Page
 * ----------------------------
 * Role-based permission matrix. Modules as rows, actions as columns.
 * Toggles persist via the permission service (simulated backend).
 *
 * Rendering architecture (performance):
 *  - `PermissionsPage` does NOT subscribe to the `permissions` array, so a
 *    single toggle never re-renders the page (header / tabs / toolbar stay put).
 *  - Each `PermissionRow` subscribes to ITS OWN module slice only, so only the
 *    row whose actions changed re-renders. Rows are `React.memo`-ized with a
 *    stable toggle handler.
 *  - `PermissionSummary` is isolated and is the only other subscriber to the
 *    matrix (it shows the live count).
 *  - The store updates a single permission immutably, preserving the reference
 *    of every other permission — that is what lets memoized rows skip work.
 */

import * as React from "react";
import { motion } from "framer-motion";
import { RotateCcwIcon, SaveIcon, ShieldCheckIcon } from "lucide-react";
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
import * as permissionService from "@/services/permission-service";
import { usePermissionStore } from "@/store/permission-store";
import { PageHeader, type Breadcrumb } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const ROLES = Object.values(UserRole);
const MODULES = Object.values(PermissionModule);
const ACTIONS = Object.values(PermissionAction);
const TOTAL_COUNT = MODULES.length * ACTIONS.length;

/** Stable empty array so rows without a grant never change reference. */
const EMPTY_ACTIONS: PermissionAction[] = [];

/** Stable toggle handler type shared by the store action and rows. */
type TogglePermission = (
  role: UserRole,
  module: PermissionModule,
  action: PermissionAction,
  enabled: boolean,
) => void | Promise<void>;

export default function PermissionsPage() {
  // Subscribe to individual slices only — NOT the whole store and NOT the
  // `permissions` array. The page therefore does not re-render on toggles.
  const loading = usePermissionStore((s) => s.loading);
  const fetchPermissions = usePermissionStore((s) => s.fetchPermissions);
  const togglePermission = usePermissionStore((s) => s.togglePermission);
  const [selectedRole, setSelectedRole] = React.useState<UserRole>(
    UserRole.MANAGER,
  );

  React.useEffect(() => {
    fetchPermissions();
  }, [fetchPermissions]);

  const isSuperAdmin = selectedRole === UserRole.SUPER_ADMIN;

  async function handleReset() {
    await permissionService.resetRolePermissions(selectedRole);
    // Bulk reset: a full reload is intentional and infrequent.
    await fetchPermissions();
    toast.success("مجوزها بازنشانی شد");
  }

  function handleSave() {
    toast.success("تغییرات ذخیره شد");
  }

  // Stable toggle wrapper (depends only on the stable store action): persists
  // the change via the store's targeted update and shows feedback, without
  // recreating a new function reference each render.
  const handleToggle = React.useCallback<TogglePermission>(
    async (role, module, action, enabled) => {
      await togglePermission(role, module, action, enabled);
      toast.success("مجوز به‌روزرسانی شد");
    },
    [togglePermission],
  );

  const breadcrumbs: Breadcrumb[] = [
    { label: "داشبورد", href: "/dashboard" },
    { label: "مجوزها" },
  ];

  return (
    <div className="space-y-6 p-4 md:p-6">
      <PageHeader
        title="مدیریت مجوزها"
        description="کنترل دسترسی نقش‌ها به ماژول‌ها و عملیات‌های مختلف"
        breadcrumbs={breadcrumbs}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleReset}>
              <RotateCcwIcon className="h-4 w-4" />
              بازنشانی
            </Button>
            <Button onClick={handleSave}>
              <SaveIcon className="h-4 w-4" />
              ذخیره تغییرات
            </Button>
          </div>
        }
      />

      {/* Role tabs */}
      <div className="flex flex-wrap gap-2">
        {ROLES.map((role) => (
          <button
            key={role}
            onClick={() => setSelectedRole(role)}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors",
              selectedRole === role
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/70",
            )}
          >
            <ShieldCheckIcon className="h-4 w-4" />
            {USER_ROLE_LABELS[role]}
          </button>
        ))}
      </div>

      <PermissionSummary role={selectedRole} />

      {/* Permission matrix */}
      <Card className="overflow-hidden p-0">
        {loading ? (
          <div className="space-y-2 p-6">
            {Array.from({ length: MODULES.length }).map((_, i) => (
              <div
                key={i}
                className="h-12 animate-pulse rounded-lg bg-muted/50"
              />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <MatrixHeader />
              <tbody>
                {MODULES.map((module, idx) => (
                  <PermissionRow
                    key={module}
                    module={module}
                    role={selectedRole}
                    isSuperAdmin={isSuperAdmin}
                    index={idx}
                    onToggle={handleToggle}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {isSuperAdmin && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
        >
          <Badge variant="secondary">توجه</Badge>
          <span>مدیر ارشد همواره دسترسی کامل دارد و مجوزهای آن غیرقابل تغییر است.</span>
        </motion.div>
      )}
    </div>
  );
}

/**
 * Live "X of Y permissions enabled" card. Isolated from the matrix: this is the
 * only matrix consumer besides the rows, so it re-renders on toggle without
 * touching the table.
 */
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
    <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h3 className="text-lg font-semibold">نقش: {USER_ROLE_LABELS[role]}</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {ROLE_DESCRIPTIONS[role]}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <div className="text-right">
          <div className="text-2xl font-bold">{enabledCount}</div>
          <div className="text-xs text-muted-foreground">از {TOTAL_COUNT} مجوز فعال</div>
        </div>
        <div className="h-12 w-12 rounded-full bg-primary/10 p-1">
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

/**
 * Static matrix header. Memoized with no changing props so it renders exactly
 * once — it never re-renders when a switch is toggled or the role changes.
 */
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
  isSuperAdmin: boolean;
  index: number;
  /** Stable store action — never changes between renders. */
  onToggle: TogglePermission;
}

/**
 * One module row. Subscribes to ONLY its own `actions` slice via a Zustand
 * selector, so it re-renders exclusively when that module's actions change.
 * `React.memo` + stable props (`onToggle`, `role`, `module`) mean the parent's
 * renders never cascade into it.
 */
const PermissionRow = React.memo(function PermissionRow({
  module,
  role,
  isSuperAdmin,
  index,
  onToggle,
}: PermissionRowProps) {
  // Select this row's actions array only. Zustand compares with Object.is, so
  // the row re-renders solely when its own `actions` reference changes.
  const actions = usePermissionStore(
    React.useCallback(
      (s) =>
        s.permissions.find((p) => p.role === role && p.module === module)
          ?.actions ?? EMPTY_ACTIONS,
      [role, module],
    ),
  );

  // Stable per-row dispatcher — depends only on stable props, so its reference
  // is preserved across renders and Switch receives stable callbacks.
  const handleActionToggle = React.useCallback(
    (action: PermissionAction, checked: boolean) =>
      onToggle(role, module, action, checked),
    [onToggle, role, module],
  );

  return (
    <tr className={cn("border-b last:border-0", index % 2 === 1 && "bg-muted/20")}>
      <td className="sticky right-0 bg-background px-4 py-3 font-medium">
        {PERMISSION_MODULE_LABELS[module]}
      </td>
      {ACTIONS.map((action) => {
        const enabled = isSuperAdmin || actions.includes(action);
        return (
          <td key={action} className="px-2 py-3 text-center">
            <div className="flex justify-center">
              <Switch
                checked={enabled}
                onCheckedChange={(checked) => handleActionToggle(action, checked)}
                disabled={isSuperAdmin}
              />
            </div>
          </td>
        );
      })}
    </tr>
  );
});
