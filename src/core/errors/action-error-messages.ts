import type { ErrorCode } from "@/core/types/action-result";

export const ERROR_MESSAGES = {
  VALIDATION_ERROR: "Datos inválidos",
  UNAUTHORIZED: "Necesitas iniciar sesión para continuar",
  FORBIDDEN: "No tienes permiso para realizar esta acción",
  NOT_FOUND: "No se encontró el recurso solicitado",
  CONFLICT: "No se pudo completar la operación por un conflicto",
  INTERNAL_ERROR: "Error inesperado. Inténtalo de nuevo",
} satisfies Record<ErrorCode, string>;
