/**
 * AMLAK CRM — Note Service
 * ------------------------
 * Simulated async data-access layer for customer Notes.
 */

import notesData from "@/mock/notes.json";
import type {
  CreateNoteInput,
  Note,
  PaginatedResponse,
  QueryParams,
  UpdateNoteInput,
} from "@/types";
import { applySort, runQuery, simulateDelay } from "./api-client";

const store: Note[] = notesData as unknown as Note[];

/** Fetch a paginated list of notes. */
export async function getNotes(params?: QueryParams): Promise<PaginatedResponse<Note>> {
  await simulateDelay();
  return runQuery(store, params);
}

/** Get a single note by id. */
export async function getNoteById(id: string): Promise<Note | null> {
  await simulateDelay();
  return store.find((n) => n.id === id) ?? null;
}

/** Create a new note. */
export async function createNote(data: CreateNoteInput): Promise<Note> {
  await simulateDelay();
  const ts = new Date().toISOString();
  const record: Note = { ...data, id: `n-${Date.now()}`, createdAt: ts, updatedAt: ts };
  store.push(record);
  return record;
}

/** Update an existing note. */
export async function updateNote(id: string, data: UpdateNoteInput): Promise<Note> {
  await simulateDelay();
  const index = store.findIndex((n) => n.id === id);
  if (index === -1) throw new Error(`Note "${id}" not found.`);
  const updated: Note = {
    ...store[index],
    ...data,
    updatedAt: new Date().toISOString(),
  };
  store[index] = updated;
  return updated;
}

/** Delete a note. */
export async function deleteNote(id: string): Promise<boolean> {
  await simulateDelay();
  const index = store.findIndex((n) => n.id === id);
  if (index === -1) return false;
  store.splice(index, 1);
  return true;
}

/** Fetch all notes for a customer, newest first. */
export async function getNotesByCustomer(customerId: string): Promise<Note[]> {
  await simulateDelay();
  return applySort(
    store.filter((n) => n.customerId === customerId),
    "createdAt",
    "desc",
  );
}
