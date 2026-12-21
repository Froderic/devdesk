export type TicketStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "IN_REVIEW"
  | "RESOLVED"
  | "CLOSED";

export type Priority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type Ticket = {
  id: number;
  version: number;
  title: string;
  description: string;
  status: TicketStatus;
  priority: Priority;
  projectName: string;
  reporterName: string;
  assigneeName: string | null;
  assigneeId: number | null;
  createdAt: string;
  updatedAt: string;
};

export type Page<T> = {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
};

export type AuditLog = {
  id: number;
  fieldChanged: string;
  oldValue: string | null;
  newValue: string | null;
  changedByName: string;
  changedAt: string;
};

export type Project = {
  id: number;
  name: string;
  description: string | null;
  createdByName: string;
  createdAt: string;
};

export const TICKET_STATUSES: TicketStatus[] = [
  "OPEN",
  "IN_PROGRESS",
  "IN_REVIEW",
  "RESOLVED",
  "CLOSED",
];

export type StatusCount = { status: TicketStatus; count: number };

export type ProjectStats = {
  total: number;
  byStatus: StatusCount[];
};
