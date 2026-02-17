import { useEffect, useState } from "react";

/**
 * Returns a value that updates only after `delayMs` have passed since the last change of `value`.
 * Useful to debounce expensive computations (e.g. recalculation) while keeping input responsive.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedValue(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);

  return debouncedValue;
}
