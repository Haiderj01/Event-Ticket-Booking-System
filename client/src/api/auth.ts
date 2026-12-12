import type { AuthSession, LoginInput, RegisterInput } from '../types';
import { apiClient } from './client';

export async function login(input: LoginInput): Promise<AuthSession> {
  const { data } = await apiClient.post<AuthSession>('/auth/login', input);
  return data;
}

export async function register(input: RegisterInput): Promise<AuthSession> {
  const { data } = await apiClient.post<AuthSession>('/auth/register', input);
  return data;
}
