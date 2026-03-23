/**
 * Safely extracts array from API response.
 * Handles both { data: [...] } and plain array responses.
 */
export function extractArray<T>(response: unknown): T[] {
  if (Array.isArray(response)) return response as T[];
  if (response && typeof response === 'object' && 'data' in response) {
    const data = (response as { data: unknown }).data;
    if (Array.isArray(data)) return data as T[];
  }
  return [];
}

/**
 * Safely extracts single object from API response.
 */
export function extractObject<T>(response: unknown): T | null {
  if (response && typeof response === 'object' && !Array.isArray(response)) {
    if ('data' in response) return (response as { data: T }).data;
    return response as T;
  }
  return null;
}
