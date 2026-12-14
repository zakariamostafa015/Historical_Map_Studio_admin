"use client";

import { useEffect, useEffectEvent, useRef } from "react";

type Position = { key: number; hash: string; depth: number };

export function useAtlasHistory<Frame>(ready: boolean, capture: () => Frame, restore: (frame: Frame) => void,
  resolve: (hash: string) => void) {
  const sequence = useRef(0);
  const position = useRef<Position | undefined>(undefined);
  const frames = useRef(new Map<number, Frame>());

  function address(hash: string, depth: number, push: boolean) {
    const next = { key: ++sequence.current, hash, depth };
    position.current = next;
    const { pathname, search } = window.location;
    const state = { ...window.history.state, studioAtlas: next };
    if (push) window.history.pushState(state, "", pathname + search + hash);
    else window.history.replaceState(state, "", pathname + search + hash);
  }

  const read = useEffectEvent(() => {
    const next = window.history.state?.studioAtlas as Position | undefined;
    const hash = window.location.hash;
    const previous = position.current;
    if (previous && next?.key === previous.key && hash === previous.hash) return;
    if (previous) frames.current.set(previous.key, capture());
    const frame = next?.hash === hash && frames.current.get(next.key);
    if (next && frame) {
      position.current = next;
      restore(frame);
    } else {
      address(hash, 0, false);
      resolve(hash);
    }
  });

  useEffect(() => {
    if (!ready) return;
    const sync = () => read();
    const frame = requestAnimationFrame(sync);
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, [ready]);

  return {
    visit(hash: string, force = false) {
      const previous = position.current;
      if (!previous) return;
      if (!force && previous.hash === hash) return;
      frames.current.set(previous.key, capture());
      address(hash, previous.depth + 1, true);
    },
    replace(hash: string) {
      const previous = position.current;
      if (previous && previous.hash !== hash) address(hash, previous.depth, false);
    },
    back() {
      if (!position.current?.depth) return false;
      window.history.back();
      return true;
    },
  };
}
