type UnauthorizedListener = () => void;

const listeners = new Set<UnauthorizedListener>();

/** Registers a callback for API 401 responses; returns an unsubscribe function. */
export function subscribeToUnauthorized(listener: UnauthorizedListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Called by the axios interceptor when the server rejects the token. */
export function notifyUnauthorized(): void {
  listeners.forEach((listener) => listener());
}
