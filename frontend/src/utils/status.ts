import type { TicketStatus } from "../types/ticket";

export function statusColor(status: TicketStatus) {
  switch (status) {
    case 'OPEN': return 'info';
    case 'IN_PROGRESS': return 'warning';
    case 'IN_REVIEW': return 'secondary';
    case 'RESOLVED': return 'success';
    case 'CLOSED': return 'default';
  }
}