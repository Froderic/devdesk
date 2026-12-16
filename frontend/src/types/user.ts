import type { Role } from "./auth";

export type User = {
  id: number;
  email: string;
  name: string;
  role: Role;
  createdAt: string;
};
