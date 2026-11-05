/**
 * SMS calculation and variable replacement helpers
 */

export interface SMSStats {
  charsCount: number;
  partsCount: number;
  charsRemainingInPart: number;
}

/**
 * Calculates Persian SMS segments and remaining characters.
 * Standard UCS-2 / Persian SMS:
 * - 1st part: up to 70 chars
 * - 2+ parts: 67 chars per part (e.g. 134 for 2 parts, 201 for 3 parts)
 */
export function calculateSMSStats(text: string): SMSStats {
  const charsCount = text.length;
  if (charsCount === 0) {
    return { charsCount: 0, partsCount: 0, charsRemainingInPart: 70 };
  }

  if (charsCount <= 70) {
    return {
      charsCount,
      partsCount: 1,
      charsRemainingInPart: 70 - charsCount,
    };
  }

  const partsCount = Math.ceil(charsCount / 67);
  const maxCharsForParts = partsCount * 67;
  const charsRemainingInPart = maxCharsForParts - charsCount;

  return {
    charsCount,
    partsCount,
    charsRemainingInPart,
  };
}

export interface DynamicData {
  customerName?: string;
  mobile?: string;
  propertyTitle?: string;
  propertyPrice?: string;
  propertyAddress?: string;
  agentName?: string;
  meetingDate?: string;
  meetingTime?: string;
}

export const DYNAMIC_VARIABLES: { key: keyof DynamicData; label: string; placeholder: string }[] = [
  { key: "customerName", label: "نام مشتری", placeholder: "{{customerName}}" },
  { key: "mobile", label: "شماره همراه", placeholder: "{{mobile}}" },
  { key: "propertyTitle", label: "عنوان ملک", placeholder: "{{propertyTitle}}" },
  { key: "propertyPrice", label: "قیمت ملک", placeholder: "{{propertyPrice}}" },
  { key: "propertyAddress", label: "آدرس ملک", placeholder: "{{propertyAddress}}" },
  { key: "agentName", label: "نام مشاور", placeholder: "{{agentName}}" },
  { key: "meetingDate", label: "تاریخ قرار/بازدید", placeholder: "{{meetingDate}}" },
  { key: "meetingTime", label: "ساعت قرار/بازدید", placeholder: "{{meetingTime}}" },
];

/**
 * Replaces dynamic placeholders in a template with customer/deal data.
 * Returns the final text and any unresolved variable names.
 */
export function replaceDynamicVariables(
  template: string,
  data: DynamicData,
): { text: string; missingVariables: string[] } {
  let result = template;
  const missing: string[] = [];

  for (const v of DYNAMIC_VARIABLES) {
    if (result.includes(v.placeholder)) {
      const val = data[v.key];
      if (val !== undefined && val !== "") {
        result = result.replaceAll(v.placeholder, val);
      } else {
        missing.push(v.label);
      }
    }
  }

  return { text: result, missingVariables: missing };
}
