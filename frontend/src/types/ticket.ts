export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'IN_REVIEW' | 'RESOLVED' | 'CLOSED';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';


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