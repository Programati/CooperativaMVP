import type { ZodError } from "zod";

import type { FieldErrors } from "@/core/types/action-result";

export function toFieldErrors(error: ZodError): FieldErrors {
  const fieldErrors: FieldErrors = {};

  for (const issue of error.issues) {
    const field = issue.path.length
      ? issue.path.map(String).join(".")
      : "_form";
    fieldErrors[field] ??= [];
    fieldErrors[field].push(issue.message);
  }

  return fieldErrors;
}
