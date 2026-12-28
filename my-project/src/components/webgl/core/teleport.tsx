"use client";

import {
  type ReactNode,
  Suspense,
  useId,
  useLayoutEffect,
  useSyncExternalStore,
} from "react";

/* Teleport: render JSX written in one place, somewhere else.
 *
 * Why we need it: a component in the page renders DOM. Its plane has to be
 * rendered *inside* <Canvas> — a different tree (R3F runs its own React
 * renderer for three.js objects). A component can't put children into a
 * tree it isn't part of.
 *
 * So we pass the JSX through a tiny shared store:
 *
 *   page:    <teleport.In>{mesh}</teleport.In>   → puts {mesh} in the store
 *   canvas:  <teleport.Out />                    → renders everything in it
 *
 * In registers on mount and removes itself on unmount, so planes come and
 * go with their components. useSyncExternalStore re-renders Out whenever
 * the store changes — React's built-in way to subscribe to outside data.
 *
 * Adapted from Atelier UI by Jérémie Nallet (MIT)
 * https://github.com/whatisjery/atelier-ui-codrops */
export function createTeleport() {
  const items = new Map<string, ReactNode>();
  const listeners = new Set<() => void>();
  let snapshot: [string, ReactNode][] = [];

  const emit = () => {
    /* A new array each time, so React sees the change. */
    snapshot = Array.from(items.entries());
    for (const listener of listeners) listener();
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };
  const getSnapshot = () => snapshot;

  function In({ children }: { children: ReactNode }) {
    const id = useId(); // stable key for this In
    useLayoutEffect(() => {
      items.set(id, children);
      emit();
      return () => {
        items.delete(id);
        emit();
      };
    }, [id, children]);
    return null; // renders nothing where it's written
  }

  function Out() {
    const list = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
    return (
      <>
        {list.map(([id, node]) => (
          /* One Suspense per item: a texture still loading doesn't hide
           * the planes that are ready. */
          <Suspense key={id} fallback={null}>
            {node}
          </Suspense>
        ))}
      </>
    );
  }

  return { In, Out };
}
