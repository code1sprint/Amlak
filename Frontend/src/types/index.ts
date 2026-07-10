/**
 * AMLAK Real Estate CRM — Core Domain Types
 * ------------------------------------------
 * Strongly-typed interfaces and enumerations for all entities in the system.
 * No `any` types are used; all domain shapes are explicitly defined.
 */

/* ============================================================================
 * Enums (string-based for readability & JSON serialization safety)
 * ========================================================================== */

/** Identifies the role a customer plays in a real-estate transaction. */
export enum CustomerType {
  BUYER = "BUYER",
  SELLER = "SELLER",
  TENANT = "TENANT",
  LANDLORD = "LANDLORD",
  INVESTOR = "INVESTOR",
}

/** Physical / legal category of a real-estate listing. */
export enum PropertyType {
  APARTMENT = "APARTMENT",
  HOUSE = "HOUSE",
  VILLA = "VILLA",
  OFFICE = "OFFICE",
  SHOP = "SHOP",
  LAND = "LAND",
}

/** Lifecycle stage of a customer's follow-up pipeline. */
export enum FollowUpStatus {
  NEW = "NEW",
  CONTACTED = "CONTACTED",
  INTERESTED = "INTERESTED",
  NEGOTIATION = "NEGOTIATION",
  CLOSED = "CLOSED",
  LOST = "LOST",
}

/** Availability of a property on the market. */
export enum PropertyStatus {
  AVAILABLE = "AVAILABLE",
  RESERVED = "RESERVED",
  SOLD = "SOLD",
  RENTED = "RENTED",
}

/** Staff / system roles driving access control. */
export enum UserRole {
  SUPER_ADMIN = "SUPER_ADMIN",
  MANAGER = "MANAGER",
  CONSULTANT = "CONSULTANT",
  ASSISTANT = "ASSISTANT",
}

/** Kinds of interaction logged against a customer. */
export enum ActivityType {
  CALL = "CALL",
  MEETING = "MEETING",
  VISIT = "VISIT",
  REMINDER = "REMINDER",
  NOTE = "NOTE",
  EMAIL = "EMAIL",
  WHATSAPP = "WHATSAPP",
}

/** Lifecycle state of a scheduled activity. */
export enum ActivityStatus {
  PENDING = "PENDING",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
}

/** Functional modules that permissions can be granted against. */
export enum PermissionModule {
  CUSTOMERS = "CUSTOMERS",
  PROPERTIES = "PROPERTIES",
  ACTIVITIES = "ACTIVITIES",
  REPORTS = "REPORTS",
  USERS = "USERS",
  SETTINGS = "SETTINGS",
}

/** Categories used to group application settings. */
export enum SettingCategory {
  GENERAL = "GENERAL",
  NOTIFICATION = "NOTIFICATION",
  APPEARANCE = "APPEARANCE",
  INTEGRATION = "INTEGRATION",
  SECURITY = "SECURITY",
}

/** Supported field types for a setting's value. */
export enum SettingType {
  TEXT = "TEXT",
  NUMBER = "NUMBER",
  BOOLEAN = "BOOLEAN",
  SELECT = "SELECT",
  COLOR = "COLOR",
  TEXTAREA = "TEXTAREA",
}

/** Granular actions that may be permitted on a module. */
export enum PermissionAction {
  VIEW = "VIEW",
  CREATE = "CREATE",
  UPDATE = "UPDATE",
  DELETE = "DELETE",
  EXPORT = "EXPORT",
  DOWNLOAD = "DOWNLOAD",
  COPY = "COPY",
  PRINT = "PRINT",
}

/* ============================================================================
 * Primitive / shared types
 * ========================================================================== */

/** ISO-8601 timestamp string (e.g. "2026-07-03T10:30:00.000Z"). */
export type ISODateString = string;

/** Geographic coordinate pair. */
export interface Coordinates {
  lat: number;
  lng: number;
}

/* ============================================================================
 * Entities
 * ========================================================================== */

/** A customer / lead tracked in the CRM. */
export interface Customer {
  id: string;
  name: string;
  phone: string;
  mobile: string;
  email: string;
  nationalCode: string;
  customerType: CustomerType;
  budget: number;
  propertyType: PropertyType;
  preferredArea: string;
  notes: string;
  followUpStatus: FollowUpStatus;
  assignedConsultantId: string;
  tags: string[];
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

/** A real-estate listing. */
export interface Property {
  id: string;
  code: string;
  title: string;
  address: string;
  city: string;
  district: string;
  area: number;
  price: number;
  mortgage: number;
  rent: number;
  propertyType: PropertyType;
  rooms: number;
  floor: number;
  parking: boolean;
  elevator: boolean;
  warehouse: boolean;
  images: string[];
  coordinates: Coordinates;
  status: PropertyStatus;
  ownerId: string;
  consultantId: string;
  description: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

/** A staff member (consultant / admin / assistant). */
export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatar: string;
  department: string;
  isActive: boolean;
  createdAt: ISODateString;
}

/** A timeline / follow-up activity attached to a customer. */
export interface Activity {
  id: string;
  customerId: string;
  type: ActivityType;
  title: string;
  description: string;
  status: ActivityStatus;
  scheduledAt: ISODateString;
  completedAt: ISODateString | null;
  consultantId: string;
  createdAt: ISODateString;
}

/** A free-form note attached to a customer. */
export interface Note {
  id: string;
  customerId: string;
  content: string;
  authorId: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

/** A scheduled follow-up task for a customer. */
export interface FollowUp {
  id: string;
  customerId: string;
  scheduledAt: ISODateString;
  status: FollowUpStatus;
  type: ActivityType;
  consultantId: string;
  notes: string;
  createdAt: ISODateString;
}

/** A permission grant for a role on a module. */
export interface Permission {
  id: string;
  role: UserRole;
  module: PermissionModule;
  actions: PermissionAction[];
}

/** A single application/system configuration record. */
export interface Setting {
  id: string;
  key: string;
  label: string;
  value: string;
  category: SettingCategory;
  type: SettingType;
  description?: string;
  /** Allowed values when `type` is SELECT. */
  options?: string[];
  isActive: boolean;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

/* ============================================================================
 * API transport types
 * ========================================================================== */

/** Pagination metadata returned with every list response. */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

/** A generic paginated list envelope. */
export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}

/** Generic API response wrapper carrying either data or an error. */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

/** Sort direction for query params. */
export type SortOrder = "asc" | "desc";

/** Common query parameters supported by the simulated API client. */
export interface QueryParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: SortOrder;
  filters?: Record<string, unknown>;
}

/* ============================================================================
 * Convenience input types (for create/update payloads)
 * ========================================================================== */

export type CreateCustomerInput = Omit<Customer, "id" | "createdAt" | "updatedAt">;
export type UpdateCustomerInput = Partial<CreateCustomerInput>;

export type CreatePropertyInput = Omit<Property, "id" | "createdAt" | "updatedAt">;
export type UpdatePropertyInput = Partial<CreatePropertyInput>;

export type CreateUserInput = Omit<User, "id" | "createdAt">;
export type UpdateUserInput = Partial<CreateUserInput>;

export type CreateActivityInput = Omit<Activity, "id" | "createdAt">;
export type UpdateActivityInput = Partial<CreateActivityInput>;

export type CreateNoteInput = Omit<Note, "id" | "createdAt" | "updatedAt">;
export type UpdateNoteInput = Partial<Pick<Note, "content">>;

export type CreateFollowUpInput = Omit<FollowUp, "id" | "createdAt">;
export type UpdateFollowUpInput = Partial<CreateFollowUpInput>;

export type CreateSettingInput = Omit<Setting, "id" | "createdAt" | "updatedAt">;
export type UpdateSettingInput = Partial<CreateSettingInput>;

/* ============================================================================
 * Archive
 * ========================================================================== */

/** Categories available in the document archive. */
export enum ArchiveCategory {
  DOCUMENT = "DOCUMENT",
  CONTRACT = "CONTRACT",
  IMAGE = "IMAGE",
  CUSTOMER = "CUSTOMER",
  PROPERTY = "PROPERTY",
}

/** A single archived file/document. */
export interface ArchiveItem {
  id: string;
  name: string;
  category: ArchiveCategory;
  tags: string[];
  /** File size in bytes (mock). */
  size: number;
  /** MIME-style file type label, e.g. "pdf", "jpg". */
  fileType: string;
  url?: string;
  uploadedBy: string;
  createdAt: ISODateString;
}

export type CreateArchiveItemInput = Omit<ArchiveItem, "id" | "createdAt">;
export type UpdateArchiveItemInput = Partial<CreateArchiveItemInput>;

/* ============================================================================
 * Support
 * ========================================================================== */

export enum TicketStatus {
  OPEN = "OPEN",
  IN_PROGRESS = "IN_PROGRESS",
  RESOLVED = "RESOLVED",
  CLOSED = "CLOSED",
}

export enum TicketPriority {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
  URGENT = "URGENT",
}

export interface SupportTicket {
  id: string;
  subject: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: string;
  createdBy: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export type CreateTicketInput = Omit<
  SupportTicket,
  "id" | "createdAt" | "updatedAt" | "status"
>;
export type UpdateTicketInput = Partial<
  Omit<SupportTicket, "id" | "createdAt" | "updatedAt">
>;
