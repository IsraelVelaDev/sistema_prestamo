'use client';

import { useCallback } from 'react';
import { useToken } from '@/stores/auth-store';

/**
 * Get token directly from localStorage (synchronous)
 * This is needed because Zustand's persist middleware may not have rehydrated yet
 */
export function getTokenFromStorage(): string | null {
  if (typeof window === 'undefined') return null;
  
  try {
    const stored = localStorage.getItem('auth-storage');
    if (!stored) return null;
    
    const parsed = JSON.parse(stored);
    return parsed.state?.token || null;
  } catch {
    return null;
  }
}

/**
 * Hook that returns a fetch function with automatic Authorization header
 */
export function useAuthFetch() {
  const token = useToken();

  const authFetch = useCallback(
    async <T = unknown>(
      url: string,
      options: RequestInit = {}
    ): Promise<{ data?: T; error?: string; success: boolean; response?: Response }> => {
      try {
        // Get token from either Zustand state or directly from localStorage
        const currentToken = token || getTokenFromStorage();
        
        const headers: HeadersInit = {
          'Content-Type': 'application/json',
          ...options.headers,
        };

        // Include token in Authorization header if available
        if (currentToken) {
          headers['Authorization'] = `Bearer ${currentToken}`;
        }

        const response = await fetch(url, {
          ...options,
          headers,
        });

        const data = await response.json();

        if (!response.ok) {
          return {
            success: false,
            error: data.error || 'Error en la solicitud',
            response,
          };
        }

        return {
          success: true,
          data: data.data || data,
          response,
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Error de conexión',
        };
      }
    },
    [token]
  );

  return { authFetch, token };
}

/**
 * Hook that returns headers with Authorization token
 * Reads directly from localStorage to avoid rehydration timing issues
 */
export function useAuthHeaders() {
  const tokenFromStore = useToken();

  const getHeaders = useCallback(
    (additionalHeaders: HeadersInit = {}): HeadersInit => {
      // Get fresh token from localStorage each time (in case it was updated)
      // Fall back to Zustand state if localStorage read fails
      const currentToken = getTokenFromStorage() || tokenFromStore;
      
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
        ...additionalHeaders,
      };

      if (currentToken) {
        headers['Authorization'] = `Bearer ${currentToken}`;
      }

      return headers;
    },
    [tokenFromStore]
  );

  // Check if we have a token (either from store or localStorage)
  const hasToken = Boolean(tokenFromStore || getTokenFromStorage());

  return { getHeaders, token: tokenFromStore, hasToken };
}
