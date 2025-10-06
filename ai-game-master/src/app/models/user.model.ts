export interface UserProfile {
  id: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: UserProfile | null;
  error: string | null;
}