import { toLatinDigits } from "@/utils/phone";

/** Substring match on full name and/or phone fields (same logic as property owner picker). */
export function customerMatchesQuery(
  customer: { name?: string; mobile?: string; phone?: string },
  query: string,
): boolean {
  const q = toLatinDigits(query).trim().toLowerCase();
  if (!q) return true;
  const name = (customer.name ?? "").toLowerCase();
  const mobile = toLatinDigits(customer.mobile ?? "").toLowerCase();
  const phone = toLatinDigits(customer.phone ?? "").toLowerCase();
  return name.includes(q) || mobile.includes(q) || phone.includes(q);
}
