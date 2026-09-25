/**
 * AMLAK CRM — Global search (fan-out across list APIs)
 */

import {
  DEAL_STATUS_LABELS,
  DEAL_TYPE_LABELS,
  LEAD_INTENT_LABELS,
  LEAD_STAGE_LABELS,
  PermissionAction,
  PermissionModule,
} from "@/constants";
import { getCustomers } from "@/services/customer-service";
import { getDeals } from "@/services/deal-service";
import { getLeads } from "@/services/lead-service";
import { getProperties } from "@/services/property-service";
import { normalizeDealStatus } from "@/types";

export type GlobalSearchResultType =
  | "property"
  | "customer"
  | "lead"
  | "deal";

export interface GlobalSearchResult {
  type: GlobalSearchResultType;
  id: string;
  title: string;
  subtitle: string;
  href: string;
}

export interface GlobalSearchEnabledModules {
  properties: boolean;
  customers: boolean;
  leads: boolean;
  deals: boolean;
}

export interface GlobalSearchGroups {
  properties: GlobalSearchResult[];
  customers: GlobalSearchResult[];
  leads: GlobalSearchResult[];
  deals: GlobalSearchResult[];
}

const EMPTY_GROUPS: GlobalSearchGroups = {
  properties: [],
  customers: [],
  leads: [],
  deals: [],
};

const PAGE_LIMIT = 5;

export function modulesFromPermissions(
  hasPermission: (
    module: PermissionModule,
    action: PermissionAction,
  ) => boolean,
): GlobalSearchEnabledModules {
  return {
    properties: hasPermission(
      PermissionModule.PROPERTIES,
      PermissionAction.VIEW,
    ),
    customers: hasPermission(
      PermissionModule.CUSTOMERS,
      PermissionAction.VIEW,
    ),
    leads: hasPermission(PermissionModule.LEADS, PermissionAction.VIEW),
    deals: hasPermission(PermissionModule.DEALS, PermissionAction.VIEW),
  };
}

/**
 * Parallel list queries for the command palette. Failed sources return [].
 */
export async function searchGlobal(
  query: string,
  enabled: GlobalSearchEnabledModules,
): Promise<GlobalSearchGroups> {
  const term = query.trim();
  if (term.length < 2) return EMPTY_GROUPS;

  const params = { page: 1, limit: PAGE_LIMIT, search: term };

  const [propertiesSettled, customersSettled, leadsSettled, dealsSettled] =
    await Promise.allSettled([
      enabled.properties
        ? getProperties(params)
        : Promise.resolve(null),
      enabled.customers
        ? getCustomers(params)
        : Promise.resolve(null),
      enabled.leads ? getLeads(params) : Promise.resolve(null),
      enabled.deals ? getDeals(params) : Promise.resolve(null),
    ]);

  const properties: GlobalSearchResult[] = [];
  if (propertiesSettled.status === "fulfilled" && propertiesSettled.value) {
    for (const p of propertiesSettled.value.data ?? []) {
      const place = [p.city, p.district].filter(Boolean).join("، ");
      properties.push({
        type: "property",
        id: p.id,
        title: p.code?.trim() ? `${p.code} — ${p.title}` : p.title,
        subtitle: place || p.address || "",
        href: `/properties/${p.id}`,
      });
    }
  }

  const customers: GlobalSearchResult[] = [];
  if (customersSettled.status === "fulfilled" && customersSettled.value) {
    for (const c of customersSettled.value.data ?? []) {
      customers.push({
        type: "customer",
        id: c.id,
        title: c.name,
        subtitle: c.mobile || c.phone || c.nationalCode || "",
        href: `/customers/${c.id}`,
      });
    }
  }

  const leads: GlobalSearchResult[] = [];
  if (leadsSettled.status === "fulfilled" && leadsSettled.value) {
    for (const l of leadsSettled.value.data ?? []) {
      const intent = LEAD_INTENT_LABELS[l.intent] ?? l.intent;
      const stage = LEAD_STAGE_LABELS[l.stage] ?? l.stage;
      const areas = (l.preferredAreas ?? []).slice(0, 2).join("، ");
      leads.push({
        type: "lead",
        id: l.id,
        title: `${intent} — ${stage}`,
        subtitle: areas || l.source || "",
        href: `/customers/${l.customerId}`,
      });
    }
  }

  const deals: GlobalSearchResult[] = [];
  if (dealsSettled.status === "fulfilled" && dealsSettled.value) {
    for (const d of dealsSettled.value.data ?? []) {
      const typeLabel = DEAL_TYPE_LABELS[d.type] ?? d.type;
      const statusLabel =
        DEAL_STATUS_LABELS[normalizeDealStatus(d.status)] ?? d.status;
      deals.push({
        type: "deal",
        id: d.id,
        title: d.code?.trim() ? `${d.code} — ${d.title}` : d.title,
        subtitle: `${typeLabel} · ${statusLabel}`,
        href: `/deals/${d.id}`,
      });
    }
  }

  return { properties, customers, leads, deals };
}

export function hasAnyResults(groups: GlobalSearchGroups): boolean {
  return (
    groups.properties.length > 0 ||
    groups.customers.length > 0 ||
    groups.leads.length > 0 ||
    groups.deals.length > 0
  );
}
