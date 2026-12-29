import { useEffect, useRef } from "react";

/** What each thing in the room does, by name, so that a button can do the same as a click on the thing itself. */
export const actions = new Map<string, () => void>();
export function useAction(id: string, fn: () => void) {
  const latest = useRef(fn);
  useEffect(() => void (latest.current = fn));
  useEffect(() => {
    actions.set(id, () => latest.current());
    return () => void actions.delete(id);
  }, [id]);
}
