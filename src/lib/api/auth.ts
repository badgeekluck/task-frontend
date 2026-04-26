import { apiClient } from "./client";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export async function loginRequest(payload: LoginPayload): Promise<void> {
  await apiClient.post("/auth/login", payload);
}

export interface RegisterResult {
  ok: true;
  autoLogin: boolean;
}

export async function registerRequest(
  payload: RegisterPayload
): Promise<RegisterResult> {
  const res = await apiClient.post<RegisterResult>("/auth/register", payload);
  return res.data;
}

export async function logoutRequest(): Promise<void> {
  await apiClient.post("/auth/logout");
}
