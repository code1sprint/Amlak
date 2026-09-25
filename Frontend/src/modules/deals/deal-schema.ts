/**
 * AMLAK CRM — Deal Form Schema (Zod)
 * Create-form validation aligned with Backend OPEN gates.
 */

import { z } from "zod";

import {
  CommissionSettlementStatus,
  DealPartyRole,
  DealStatus,
  DealType,
  LeadIntent,
  type CreateDealInput,
  type Lead,
  type Property,
} from "@/types";
import { toLatinDigits } from "@/utils/phone";

const DEAL_TYPE_VALUES = Object.values(DealType) as [DealType, ...DealType[]];

/** Empty input → undefined; otherwise non-negative number. Accepts grouped digits. */
const optionalMoney = z.preprocess((value) => {
  if (value === "" || value === null || value === undefined) return undefined;
  if (typeof value === "string") {
    const digits = toLatinDigits(value).replace(/[^\d.]/g, "");
    if (!digits) return undefined;
    return digits;
  }
  return value;
}, z.coerce.number().min(0, "مبلغ نمی‌تواند منفی باشد").optional());

export const dealSchema = z
  .object({
    type: z.enum(DEAL_TYPE_VALUES, { message: "نوع معامله الزامی است" }),
    title: z.string().trim().optional(),
    propertyId: z.string().trim().optional().default(""),
    leadId: z.string().trim().optional().default(""),
    primaryConsultantId: z.string().trim().min(1, "مشاور الزامی است"),
    demandCustomerId: z.string().trim().optional().default(""),
    agreedPrice: optionalMoney,
    mortgageAmount: optionalMoney,
    rentAmount: optionalMoney,
    commissionTotal: optionalMoney,
    paymentTerms: z.string().trim().optional().default(""),
    notes: z.string().trim().optional().default(""),
  })
  .superRefine((val, ctx) => {
    if (!val.propertyId) {
      ctx.addIssue({
        code: "custom",
        path: ["propertyId"],
        message: "برای معامله باز، انتخاب ملک الزامی است",
      });
    }

    if (!val.demandCustomerId) {
      ctx.addIssue({
        code: "custom",
        path: ["demandCustomerId"],
        message:
          val.type === DealType.RENT
            ? "انتخاب مستأجر الزامی است"
            : val.type === DealType.PARTICIPATION
              ? "انتخاب طرف مشارکت الزامی است"
              : "انتخاب خریدار الزامی است",
      });
    }
  });

export type DealFormValues = z.infer<typeof dealSchema>;

export const dealDefaultValues: DealFormValues = {
  type: DealType.SALE,
  title: "",
  propertyId: "",
  leadId: "",
  primaryConsultantId: "",
  demandCustomerId: "",
  agreedPrice: undefined,
  mortgageAmount: undefined,
  rentAmount: undefined,
  commissionTotal: undefined,
  paymentTerms: "",
  notes: "",
};

export function demandRoleForType(type: DealType): DealPartyRole {
  if (type === DealType.RENT) return DealPartyRole.TENANT;
  if (type === DealType.PARTICIPATION) {
    return DealPartyRole.PARTICIPATION_PARTNER;
  }
  return DealPartyRole.BUYER;
}

export function demandPartyLabel(type: DealType): string {
  if (type === DealType.RENT) return "مستأجر";
  if (type === DealType.PARTICIPATION) return "طرف مشارکت";
  return "خریدار";
}

/** Lead intent that is compatible with a deal type. */
export function leadIntentForDealType(type: DealType): LeadIntent | null {
  if (type === DealType.RENT) return LeadIntent.RENT;
  if (type === DealType.SALE || type === DealType.PRE_SALE) {
    return LeadIntent.BUY;
  }
  return null;
}

export function filterPropertiesForType(
  properties: Property[],
  type: DealType,
): Property[] {
  return properties.filter((p) => !p.dealType || p.dealType === type);
}

export function filterLeadsForType(leads: Lead[], type: DealType): Lead[] {
  const intent = leadIntentForDealType(type);
  if (!intent) return [];
  return leads.filter((l) => l.intent === intent);
}

export function formValuesToCreateDealInput(
  values: DealFormValues,
): CreateDealInput {
  const demandRole = demandRoleForType(values.type);
  const leadId = values.leadId?.trim() || undefined;
  const propertyId = values.propertyId?.trim() || undefined;
  const demandCustomerId = values.demandCustomerId?.trim() || undefined;

  const financials =
    values.type === DealType.RENT
      ? {
          mortgageAmount: values.mortgageAmount,
          rentAmount: values.rentAmount,
          paymentTerms: values.paymentTerms || undefined,
          currency: "IRR",
        }
      : {
          agreedPrice: values.agreedPrice,
          paymentTerms: values.paymentTerms || undefined,
          currency: "IRR",
        };

  const parties = demandCustomerId
    ? [
        {
          customerId: demandCustomerId,
          role: demandRole,
          isPrimary: true,
        },
      ]
    : [];

  return {
    type: values.type,
    status: DealStatus.OPEN,
    title: values.title?.trim() || undefined,
    propertyId,
    leadId,
    primaryConsultantId: values.primaryConsultantId,
    parties,
    financials,
    commission: {
      totalAmount: values.commissionTotal,
      settlementStatus: CommissionSettlementStatus.UNSETTLED,
    },
    notes: values.notes?.trim() || "",
    skipAutoParties: false,
  };
}

/** Map common Backend English errors to Persian for toast UX. */
export function localizeDealApiError(message: string): string {
  const map: Record<string, string> = {
    "property not found": "ملک یافت نشد",
    "lead not found": "لید یافت نشد",
    "property dealType mismatch": "نوع معامله با نوع فایل ملک هم‌خوان نیست",
    "lead intent mismatch": "قصد لید با نوع معامله هم‌خوان نیست",
    "property already has an active deal":
      "این ملک هم‌اکنون یک معامله باز دارد",
    "lead already has an open deal": "این لید هم‌اکنون یک معامله باز دارد",
    "party customer not found": "یکی از طرفین معامله در سیستم یافت نشد",
    "demand party is required for open deal":
      "برای معامله باز، طرف تقاضا الزامی است",
    "propertyId is required for open deal": "برای معامله باز، ملک الزامی است",
    "demand party is required for active negotiation":
      "برای معامله باز، طرف تقاضا الزامی است",
    "propertyId is required for active negotiation":
      "برای معامله باز، ملک الزامی است",
    "propertyId is required": "انتخاب ملک الزامی است",
    "demand party is required": "طرف تقاضا الزامی است",
    "supply party is required": "طرف عرضه (مالک/فروشنده/موجر) الزامی است",
    "agreed financial amount is required":
      "مبلغ توافقی (یا رهن/اجاره) الزامی است",
    "signed contract or contract document is required":
      "قرارداد امضا‌شده یا پیوست قرارداد الزامی است",
    "cancelReason is required (min 3 chars)":
      "دلیل لغو الزامی است (حداقل ۳ کاراکتر)",
    "invalid status": "وضعیت نامعتبر است",
    "invalid status transition": "این تغییر وضعیت مجاز نیست",
    "invalid type": "نوع معامله نامعتبر است",
    "type can only change while OPEN":
      "تغییر نوع فقط وقتی معامله باز است مجاز است",
    "type can only change before AGREED":
      "تغییر نوع فقط وقتی معامله باز است مجاز است",
    "propertyId can only change while OPEN":
      "تغییر ملک فقط وقتی معامله باز است مجاز است",
    "propertyId can only change in DRAFT or ACTIVE_NEGOTIATION":
      "تغییر ملک فقط وقتی معامله باز است مجاز است",
    "type and primaryConsultantId are required":
      "نوع معامله و مشاور الزامی است",
    "only open or cancelled deals can be deleted":
      "حذف فقط برای معامله باز یا لغوشده مجاز است",
    "only draft or cancelled deals can be deleted":
      "حذف فقط برای معامله باز یا لغوشده مجاز است",
    "deal can only be deleted in DRAFT or CANCELLED":
      "حذف فقط برای معامله باز یا لغوشده مجاز است",
    "only the listing consultant can create or close a deal on this property":
      "فقط مشاور صاحب این فایل می‌تواند روی آن معامله بسازد یا ببندد",
  };
  return map[message] ?? message;
}
