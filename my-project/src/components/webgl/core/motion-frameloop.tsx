"use client";

import { advance, useStore } from "@react-three/fiber";
import { cancelFrame, type FrameData, frame } from "motion";
import { useEffect } from "react";

/* From Step 4. Put inside a <Canvas frameloop="never">: renders one frame
 * in Motion's `postRender` phase, after Lenis has scrolled. */
export function MotionFrameloop() {
  const store = useStore();

  useEffect(() => {
    let start: number | null = null;
    const tick = (data: FrameData) => {
      if (start === null) start = data.timestamp;
      advance((data.timestamp - start) / 1000, true, store.getState());
    };
    frame.postRender(tick, true);
    return () => cancelFrame(tick);
  }, [store]);

  return null;
}
