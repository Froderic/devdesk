import type { Role } from "../types/auth";

const isDevOrAdmin = (role?: Role) => role === "DEVELOPER" || role === "ADMIN";

// Mirrors SecurityConfig in backend
export const can = {
  editTicket: isDevOrAdmin,
  assignTicket: isDevOrAdmin,
  createProject: (role?: Role) => role === "ADMIN",
  deleteTicket: (role?: Role) => role === "ADMIN",
};
