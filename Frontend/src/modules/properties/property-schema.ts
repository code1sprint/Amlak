/**
 * AMLAK CRM — Property Form Schema (Zod)
 * --------------------------------------
 * Single source of truth for property create/edit validation. The schema is
 * shared between the form (React Hook Form via zodResolver), the detail page
 * and any programmatic validation.
 *
 * The inferred type is intentionally compatible with `CreatePropertyInput` so
 * a validated payload can be handed straight to the property store.
 */

import { z } from "zod";

import { PropertyStatus, PropertyType } from "@/types";

/* ----------------------------------------------------------------------------
 * Regex helpers
 * * -------------------------------------------------------------------------- */

/** Property code format: "P-" followed by at least 3 digits (e.g. P-001). */
const CODE_REGEX = /^P-\d{3,}$/;

/* ----------------------------------------------------------------------------
 * Enum tuples (kept in sync with the domain enums in @/types)
 * -------------------------------------------------------------------------- */

export const PROPERTY_TYPE_VALUES = Object.values(PropertyType);
export const PROPERTY_STATUS_VALUES = Object.values(PropertyStatus);

/* ----------------------------------------------------------------------------
 * Helpers
 * -------------------------------------------------------------------------- */

/** A number that may be left empty (rendered as undefined) or coerced. */
const optionalNumber = (
  refine?: (n: number) => boolean,
  message?: string,
) =>
  z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? undefined : value),
    refine
      ? z.coerce
          .number()
          .refine(refine, message ?? "Invalid number")
          .optional()
      : z.coerce.number().optional(),
  );

/* ----------------------------------------------------------------------------
 * Schema
 * -------------------------------------------------------------------------- */

export const propertySchema = z.object({
  code: z
    .string({ message: "Code is required" })
    .trim()
    .min(1, "Code is required")
    .regex(CODE_REGEX, "Code must be in the format P-### (e.g. P-001)"),
  title: z
    .string({ message: "Title is required" })
    .trim()
    .min(3, "Title must be at least 3 characters"),
  address: z
    .string({ message: "Address is required" })
    .trim()
    .min(1, "Address is required"),
  city: z
    .string({ message: "City is required" })
    .trim()
    .min(1, "City is required"),
  district: z.string().trim(),
  area: z.coerce
    .number({ message: "Area is required" })
    .min(0, "Area cannot be negative"),
  price: z.coerce
    .number({ message: "Price is required" })
    .min(0, "Price cannot be negative"),
  mortgage: optionalNumber((n) => n >= 0, "Mortgage cannot be negative"),
  rent: optionalNumber((n) => n >= 0, "Rent cannot be negative"),
  propertyType: z.enum(PROPERTY_TYPE_VALUES),
  rooms: optionalNumber((n) => n >= 0, "Rooms cannot be negative"),
  floor: optionalNumber((n) => Number.isInteger(n), "Floor must be a whole number"),
  parking: z.boolean(),
  elevator: z.boolean(),
  warehouse: z.boolean(),
  status: z.enum(PROPERTY_STATUS_VALUES),
  ownerId: z.string().trim(),
  consultantId: z.string().trim(),
  coordinates: z
    .object({
      lat: z.coerce.number().min(-90, "Lat must be between -90 and 90").max(90, "Lat must be between -90 and 90"),
      lng: z.coerce.number().min(-180, "Lng must be between -180 and 180").max(180, "Lng must be between -180 and 180"),
    })
    .nullable()
    .optional(),
  description: z.string().trim(),
  images: z.array(z.string().url("Must be a valid URL")).default([]),
});

export type PropertyFormValues = z.infer<typeof propertySchema>;

/** Fresh default values for the create form. */
export const propertyDefaultValues: PropertyFormValues = {
  code: "",
  title: "",
  address: "",
  city: "",
  district: "",
  area: 0,
  price: 0,
  mortgage: undefined,
  rent: undefined,
  propertyType: PropertyType.APARTMENT,
  rooms: undefined,
  floor: undefined,
  parking: false,
  elevator: false,
  warehouse: false,
  status: PropertyStatus.AVAILABLE,
  ownerId: "",
  consultantId: "",
  coordinates: undefined,
  description: "",
  images: [],
};

/**
 * Convert a `Property` (or partial input) into form-friendly values for edit
 * mode. Guarantees every field is present (never undefined) where the form
 * expects a controlled value.
 */
export function propertyToFormValues(
  property: Partial<
    Omit<
      import("@/types").Property,
      "id" | "createdAt" | "updatedAt"
    >
  >,
): PropertyFormValues {
  return {
    code: property.code ?? "",
    title: property.title ?? "",
    address: property.address ?? "",
    city: property.city ?? "",
    district: property.district ?? "",
    area: property.area ?? 0,
    price: property.price ?? 0,
    mortgage: property.mortgage ?? undefined,
    rent: property.rent ?? undefined,
    propertyType: property.propertyType ?? PropertyType.APARTMENT,
    rooms: property.rooms ?? undefined,
    floor: property.floor ?? undefined,
    parking: property.parking ?? false,
    elevator: property.elevator ?? false,
    warehouse: property.warehouse ?? false,
    status: property.status ?? PropertyStatus.AVAILABLE,
    ownerId: property.ownerId ?? "",
    consultantId: property.consultantId ?? "",
    coordinates: property.coordinates ?? undefined,
    description: property.description ?? "",
    images: property.images ?? [],
  };
}

/**
 * Cast a validated form payload to the `CreatePropertyInput` shape expected by
 * the property store. Runtime-safe because the schema guarantees the required
 * fields are present; optional/nullable fields are normalised to the entity
 * defaults (0 / false / "" / {0,0}).
 */
export function formValuesToCreateInput(
  values: PropertyFormValues,
): import("@/types").CreatePropertyInput {
  return {
    code: values.code,
    title: values.title,
    address: values.address,
    city: values.city,
    district: values.district,
    area: values.area,
    price: values.price,
    mortgage: values.mortgage ?? 0,
    rent: values.rent ?? 0,
    propertyType: values.propertyType,
    rooms: values.rooms ?? 0,
    floor: values.floor ?? 0,
    parking: values.parking,
    elevator: values.elevator,
    warehouse: values.warehouse,
    images: values.images,
    coordinates: values.coordinates ?? { lat: 0, lng: 0 },
    status: values.status,
    ownerId: values.ownerId,
    consultantId: values.consultantId,
    description: values.description,
  };
}
