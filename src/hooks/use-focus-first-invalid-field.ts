import { useEffect, type RefObject } from "react";

export function useFocusFirstInvalidField(
  formRef: RefObject<HTMLFormElement | null>,
  hasErrors: boolean,
) {
  useEffect(() => {
    if (!hasErrors) return;
    const frame = requestAnimationFrame(() => {
      formRef.current
        ?.querySelector<HTMLElement>('[aria-invalid="true"]')
        ?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [formRef, hasErrors]);
}
