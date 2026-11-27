"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { changeTemporaryPasswordAction } from "@/actions/auth/changeTemporaryPassword.action";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { toFieldErrors } from "@/core/errors/zod-field-errors";
import { changeTemporaryPasswordSchema } from "@/core/schemas/auth/changeTemporaryPassword.schema";
import type { FieldErrors } from "@/core/types/action-result";

export function ChangeTemporaryPasswordForm() {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const parsed = changeTemporaryPasswordSchema.safeParse({
      newPassword,
      confirmPassword,
    });

    if (!parsed.success) {
      setFieldErrors(toFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    startTransition(async () => {
      try {
        const result = await changeTemporaryPasswordAction(parsed.data);

        if (!result.ok) {
          setFieldErrors(result.error.fieldErrors ?? {});
          if (result.error.code !== "VALIDATION_ERROR") {
            toast.error(result.error.message);
          }
          return;
        }

        setNewPassword("");
        setConfirmPassword("");
        toast.success(result.message);
        router.replace(result.data.redirectTo);
        router.refresh();
      } catch (error) {
        console.error("ChangeTemporaryPasswordForm request failed", {
          errorName: error instanceof Error ? error.name : "UnknownError",
        });
        toast.error(
          "No se pudo actualizar la contraseña. Inténtalo nuevamente.",
        );
      }
    });
  }

  const newPasswordError = fieldErrors.newPassword?.[0];
  const confirmPasswordError = fieldErrors.confirmPassword?.[0];

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FieldGroup>
        <Field data-invalid={Boolean(newPasswordError)}>
          <FieldLabel htmlFor="new-password">Nueva contraseña</FieldLabel>
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => {
              setNewPassword(event.target.value);
              setFieldErrors((current) => {
                const next = { ...current };
                delete next.newPassword;
                delete next.confirmPassword;
                return next;
              });
            }}
            disabled={isPending}
            aria-invalid={Boolean(newPasswordError)}
          />
          <FieldDescription>
            Debe tener entre 8 y 72 caracteres y no puede ser la contraseña
            temporal actual.
          </FieldDescription>
          <FieldError>{newPasswordError}</FieldError>
        </Field>

        <Field data-invalid={Boolean(confirmPasswordError)}>
          <FieldLabel htmlFor="confirm-password">
            Confirmar contraseña
          </FieldLabel>
          <Input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              setFieldErrors((current) => {
                const next = { ...current };
                delete next.confirmPassword;
                return next;
              });
            }}
            disabled={isPending}
            aria-invalid={Boolean(confirmPasswordError)}
          />
          <FieldError>{confirmPasswordError}</FieldError>
        </Field>

        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? (
            <>
              <Spinner data-icon="inline-start" />
              Actualizando contraseña...
            </>
          ) : (
            "Guardar contraseña"
          )}
        </Button>
      </FieldGroup>
    </form>
  );
}
