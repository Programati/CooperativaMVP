"use client";

import { useRef, useState, useTransition, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { changeTemporaryPasswordAction } from "@/actions/auth/changeTemporaryPassword.action";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { toFieldErrors } from "@/core/errors/zod-field-errors";
import { changeTemporaryPasswordSchema } from "@/core/schemas/auth/changeTemporaryPassword.schema";
import type { FieldErrors } from "@/core/types/action-result";
import { useResetFormStateOnNavigation } from "@/hooks/use-reset-form-state-on-navigation";
import { useFocusFirstInvalidField } from "@/hooks/use-focus-first-invalid-field";
import { EyeIcon, EyeSlashIcon } from "@phosphor-icons/react";

export function ChangeTemporaryPasswordForm() {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isNewPasswordVisible, setIsNewPasswordVisible] = useState(false);
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] =
    useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstInvalidField(formRef, Object.keys(fieldErrors).length > 0);
  const [isPending, startTransition] = useTransition();

  useResetFormStateOnNavigation(() => {
    setFieldErrors({});
    setNewPassword("");
    setConfirmPassword("");
    setIsNewPasswordVisible(false);
    setIsConfirmPasswordVisible(false);
  });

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
        setIsNewPasswordVisible(false);
        setIsConfirmPasswordVisible(false);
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
    <form ref={formRef} onSubmit={handleSubmit} noValidate>
      <FieldGroup>
        <Field data-invalid={Boolean(newPasswordError)}>
          <FieldLabel htmlFor="new-password">Nueva contraseña</FieldLabel>
          <InputGroup>
            <InputGroupInput
              id="new-password"
              type={isNewPasswordVisible ? "text" : "password"}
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
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-sm"
                aria-label={
                  isNewPasswordVisible
                    ? "Ocultar nueva contraseña"
                    : "Mostrar nueva contraseña"
                }
                aria-pressed={isNewPasswordVisible}
                disabled={isPending}
                onClick={() => setIsNewPasswordVisible((visible) => !visible)}
              >
                {isNewPasswordVisible ? (
                  <EyeSlashIcon aria-hidden="true" />
                ) : (
                  <EyeIcon aria-hidden="true" />
                )}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
          <FieldDescription>
            Debe tener mínimo 8 caracteres y no puede ser la contraseña temporal
            actual.
          </FieldDescription>
          <FieldError>{newPasswordError}</FieldError>
        </Field>

        <Field data-invalid={Boolean(confirmPasswordError)}>
          <FieldLabel htmlFor="confirm-password">
            Confirmar contraseña
          </FieldLabel>
          <InputGroup>
            <InputGroupInput
              id="confirm-password"
              type={isConfirmPasswordVisible ? "text" : "password"}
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
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-sm"
                aria-label={
                  isConfirmPasswordVisible
                    ? "Ocultar confirmación de contraseña"
                    : "Mostrar confirmación de contraseña"
                }
                aria-pressed={isConfirmPasswordVisible}
                disabled={isPending}
                onClick={() =>
                  setIsConfirmPasswordVisible((visible) => !visible)
                }
              >
                {isConfirmPasswordVisible ? (
                  <EyeSlashIcon aria-hidden="true" />
                ) : (
                  <EyeIcon aria-hidden="true" />
                )}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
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
