import type { ErrorCode } from "@/core/types/action-result";

type CreateUserErrorCode = Extract<
  ErrorCode,
  "CONFLICT" | "FORBIDDEN" | "INTERNAL_ERROR" | "VALIDATION_ERROR"
>;

export const SERVICE_ERROR_MESSAGES: Record<CreateUserErrorCode, string> = {
  CONFLICT: "Ya existe una cuenta o un dato de socio con esos datos.",
  FORBIDDEN: "No tienes permiso para realizar esta acción",
  INTERNAL_ERROR: "Error inesperado. Inténtalo de nuevo",
  VALIDATION_ERROR: "Revisa los datos ingresados",
};

export function mapProvisionError(code?: string): CreateUserErrorCode {
  if (code === "42501") return "FORBIDDEN";
  if (code === "23505") return "CONFLICT";
  if (code === "23502" || code === "23514") return "VALIDATION_ERROR";
  return "INTERNAL_ERROR";
}