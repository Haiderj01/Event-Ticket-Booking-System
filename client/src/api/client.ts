import axios from 'axios';

import { notifyUnauthorized } from '../auth/authEvents';
import { readAuth } from '../auth/storage';
import type { ErrorDetail } from '../types';

/** Shared axios instance: base URL plus bearer-token handling. */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:5001/api',
});

apiClient.interceptors.request.use((config) => {
  const { token } = readAuth();

  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      notifyUnauthorized();
    }

    return Promise.reject(error);
  },
);

interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
    details?: ErrorDetail[];
  };
}

function errorBody(error: unknown): ApiErrorBody | undefined {
  if (!axios.isAxiosError(error)) {
    return undefined;
  }

  return error.response?.data as ApiErrorBody | undefined;
}

export function apiErrorCode(error: unknown): string | null {
  return errorBody(error)?.error?.code ?? null;
}

export function apiErrorMessage(error: unknown, fallback: string): string {
  return errorBody(error)?.error?.message ?? fallback;
}

export function apiErrorDetails(error: unknown): ErrorDetail[] {
  return errorBody(error)?.error?.details ?? [];
}
