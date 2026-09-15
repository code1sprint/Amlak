"use client";

/**
 * AMLAK CRM — Deal edit dialog (financials / commission / contract / notes)
 */

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";

import {
  COMMISSION_SETTLEMENT_LABELS,
  DEAL_CONTRACT_KIND_LABELS,
  DEAL_CONTRACT_STATUS_LABELS,
} from "@/constants";
import {
  CommissionSettlementStatus,
  DealContractKind,
  DealContractStatus,
  DealType,
  type Deal,
  type UpdateDealInput,
} from "@/types";
import * as dealService from "@/services/deal-service";
import { ApiError } from "@/services/http-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { localizeDealApiError } from "./deal-schema";

const NONE = "__none__";

function moneyToInput(v?: number | null): string {
  if (v == null) return "";
  return String(v);
}

function parseMoney(raw: string): number | undefined {
  const t = raw.trim();
  if (!t) return undefined;
  const n = Number(t);
  if (!Number.isFinite(n) || n < 0) return undefined;
  return n;
}

export interface DealEditDialogProps {
  deal: Deal;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (deal: Deal) => void;
}

export function DealEditDialog({
  deal,
  open,
  onOpenChange,
  onSaved,
}: DealEditDialogProps) {
  const isRent = deal.type === DealType.RENT;

  const [title, setTitle] = React.useState(deal.title ?? "");
  const [agreedPrice, setAgreedPrice] = React.useState(
    moneyToInput(deal.financials.agreedPrice),
  );
  const [mortgageAmount, setMortgageAmount] = React.useState(
    moneyToInput(deal.financials.mortgageAmount),
  );
  const [rentAmount, setRentAmount] = React.useState(
    moneyToInput(deal.financials.rentAmount),
  );
  const [paymentTerms, setPaymentTerms] = React.useState(
    deal.financials.paymentTerms ?? "",
  );
  const [commissionTotal, setCommissionTotal] = React.useState(
    moneyToInput(deal.commission.totalAmount),
  );
  const [settlementStatus, setSettlementStatus] =
    React.useState<CommissionSettlementStatus>(
      deal.commission.settlementStatus,
    );
  const [contractStatus, setContractStatus] = React.useState<DealContractStatus>(
    deal.contract.status,
  );
  const [contractKind, setContractKind] = React.useState<string>(
    deal.contract.kind || NONE,
  );
  const [contractNumber, setContractNumber] = React.useState(
    deal.contract.number ?? "",
  );
  const [trackingCode, setTrackingCode] = React.useState(
    deal.contract.trackingCode ?? "",
  );
  const [notes, setNotes] = React.useState(deal.notes ?? "");
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setTitle(deal.title ?? "");
    setAgreedPrice(moneyToInput(deal.financials.agreedPrice));
    setMortgageAmount(moneyToInput(deal.financials.mortgageAmount));
    setRentAmount(moneyToInput(deal.financials.rentAmount));
    setPaymentTerms(deal.financials.paymentTerms ?? "");
    setCommissionTotal(moneyToInput(deal.commission.totalAmount));
    setSettlementStatus(deal.commission.settlementStatus);
    setContractStatus(deal.contract.status);
    setContractKind(deal.contract.kind || NONE);
    setContractNumber(deal.contract.number ?? "");
    setTrackingCode(deal.contract.trackingCode ?? "");
    setNotes(deal.notes ?? "");
  }, [deal, open]);

  async function onSave() {
    const payload: UpdateDealInput = {
      title: title.trim() || undefined,
      notes: notes.trim(),
      financials: isRent
        ? {
            mortgageAmount: parseMoney(mortgageAmount),
            rentAmount: parseMoney(rentAmount),
            paymentTerms: paymentTerms.trim() || undefined,
            currency: deal.financials.currency || "IRR",
          }
        : {
            agreedPrice: parseMoney(agreedPrice),
            paymentTerms: paymentTerms.trim() || undefined,
            currency: deal.financials.currency || "IRR",
          },
      commission: {
        totalAmount: parseMoney(commissionTotal),
        settlementStatus,
      },
      contract: {
        status: contractStatus,
        kind:
          contractKind === NONE
            ? ""
            : (contractKind as DealContractKind),
        number: contractNumber.trim() || undefined,
        trackingCode: trackingCode.trim() || undefined,
      },
    };

    setSaving(true);
    try {
      const updated = await dealService.updateDeal(deal.id, payload);
      toast.success("معامله به‌روزرسانی شد");
      onSaved(updated);
      onOpenChange(false);
    } catch (err) {
      const raw =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "خطا در ذخیره";
      toast.error(localizeDealApiError(raw));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>ویرایش معامله</DialogTitle>
          <DialogDescription>
            مالی، کمیسیون، قرارداد و یادداشت را به‌روز کنید.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[65vh] space-y-4 overflow-y-auto pr-1">
          <div className="space-y-1.5">
            <Label htmlFor="deal-title">عنوان</Label>
            <Input
              id="deal-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={deal.code}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {isRent ? (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="deal-mortgage">رهن (ریال)</Label>
                  <Input
                    id="deal-mortgage"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={mortgageAmount}
                    onChange={(e) => setMortgageAmount(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="deal-rent">اجاره ماهانه (ریال)</Label>
                  <Input
                    id="deal-rent"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={rentAmount}
                    onChange={(e) => setRentAmount(e.target.value)}
                  />
                </div>
              </>
            ) : (
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="deal-price">مبلغ توافقی (ریال)</Label>
                <Input
                  id="deal-price"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={agreedPrice}
                  onChange={(e) => setAgreedPrice(e.target.value)}
                />
              </div>
            )}
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="deal-terms">شرایط پرداخت</Label>
              <Input
                id="deal-terms"
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="deal-commission">کمیسیون کل (ریال)</Label>
              <Input
                id="deal-commission"
                type="number"
                inputMode="numeric"
                min={0}
                value={commissionTotal}
                onChange={(e) => setCommissionTotal(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>وضعیت تسویه</Label>
              <Select
                value={settlementStatus}
                onValueChange={(v) => {
                  if (v) setSettlementStatus(v as CommissionSettlementStatus);
                }}
                items={Object.values(CommissionSettlementStatus).map((s) => ({
                  value: s,
                  label: COMMISSION_SETTLEMENT_LABELS[s],
                }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(CommissionSettlementStatus).map((s) => (
                    <SelectItem key={s} value={s}>
                      {COMMISSION_SETTLEMENT_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>وضعیت قرارداد</Label>
              <Select
                value={contractStatus}
                onValueChange={(v) => {
                  if (v) setContractStatus(v as DealContractStatus);
                }}
                items={Object.values(DealContractStatus).map((s) => ({
                  value: s,
                  label: DEAL_CONTRACT_STATUS_LABELS[s],
                }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(DealContractStatus).map((s) => (
                    <SelectItem key={s} value={s}>
                      {DEAL_CONTRACT_STATUS_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>نوع قرارداد</Label>
              <Select
                value={contractKind}
                onValueChange={(v) => {
                  if (v) setContractKind(v);
                }}
                items={[
                  { value: NONE, label: "نامشخص" },
                  ...Object.values(DealContractKind).map((k) => ({
                    value: k,
                    label: DEAL_CONTRACT_KIND_LABELS[k],
                  })),
                ]}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>نامشخص</SelectItem>
                  {Object.values(DealContractKind).map((k) => (
                    <SelectItem key={k} value={k}>
                      {DEAL_CONTRACT_KIND_LABELS[k]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="deal-contract-no">شماره قرارداد</Label>
              <Input
                id="deal-contract-no"
                value={contractNumber}
                onChange={(e) => setContractNumber(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="deal-tracking">کد رهگیری</Label>
              <Input
                id="deal-tracking"
                value={trackingCode}
                onChange={(e) => setTrackingCode(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="deal-notes">یادداشت</Label>
            <Textarea
              id="deal-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            انصراف
          </Button>
          <Button onClick={() => void onSave()} disabled={saving}>
            {saving ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                در حال ذخیره…
              </>
            ) : (
              "ذخیره"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
