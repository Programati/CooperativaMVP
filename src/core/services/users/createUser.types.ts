import type { ErrorCode } from "@/core/types/action-result";

export type CreateUserErrorCode = Extract<
  ErrorCode,
  "CONFLICT" | "FORBIDDEN" | "INTERNAL_ERROR" | "VALIDATION_ERROR"
>;

export type CreateUserResult =
  | { ok: true; data: CreateUserData }
  | {
      ok: false;
      code: CreateUserErrorCode;
      message?: string;
    };

export type CreateUserData = {
  userId: string;
  temporaryPassword: string;
};