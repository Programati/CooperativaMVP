"use client";

import { useLayoutEffect, useRef } from "react";

export function useResetFormStateOnNavigation(resetState: () => void) {
  const resetStateRef = useRef(resetState);

  useLayoutEffect(() => {
    resetStateRef.current = resetState;
  });

  useLayoutEffect(() => {
    return () => resetStateRef.current();
  }, []);
}
