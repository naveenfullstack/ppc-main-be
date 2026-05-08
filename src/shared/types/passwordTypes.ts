// Password-related types
export interface Password {
  passwordId: string;
  workspaceId: string;
  userId?: string;
  name: string;
  username?: string;
  password: string;
  url?: string;
  notes?: string;
  createdAt: number;
  updatedAt: number;
  category?: string;
}

export interface CreatePasswordInput {
  passwordId: string;
  workspaceId: string;
  name: string;
  username?: string;
  password: string;
  url?: string;
  notes?: string;
  category?: string;
}

export interface UpdatePasswordInput {
  passwordId: string;
  name?: string;
  username?: string;
  password?: string;
  url?: string;
  notes?: string;
  category?: string;
}
