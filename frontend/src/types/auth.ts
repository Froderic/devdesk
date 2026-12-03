export type Role = 'ADMIN' | 'DEVELOPER' | 'REPORTER';

export type LoginResponse = {
  token: string;
  email: string;
  role: Role;
};