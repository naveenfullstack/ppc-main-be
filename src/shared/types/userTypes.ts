// User-related types
export interface User {
  userId: string;
  email: string;
  name?: string;
  password?: string;
  createdAt: number;
  updatedAt: number;
  isActive?: boolean;
}

export interface CreateUserInput {
  userId: string;
  email: string;
  name?: string;
  password?: string;
}

export interface UpdateUserInput {
  userId: string;
  email?: string;
  name?: string;
  password?: string;
}
