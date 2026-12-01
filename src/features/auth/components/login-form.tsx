"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import { toast } from "sonner";
import { EyeIcon, EyeSlashIcon } from "@phosphor-icons/react";
import { useQueryClient } from "@tanstack/react-query";

import { signInAction } from "@/actions/auth/login.action";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { toFieldErrors } from "@/core/errors/zod-field-errors";
import {
  signInSchema,
  type SignInInput,
} from "@/core/schemas/auth/auth.schema";
import type { FieldErrors } from "@/core/types/action-result";
import { useResetFormStateOnNavigation } from "@/hooks/use-reset-form-state-on-navigation";

export function LoginForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useResetFormStateOnNavigation(() => {
    setFieldErrors({});
    setFormError(null);
    setPassword("");
    setIsPasswordVisible(false);
  });

  function updateField(field: keyof SignInInput, value: string) {
    if (field === "email") {
      setEmail(value);
    } else {
      setPassword(value);
    }

    setFieldErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    setFormError(null);
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const parsed = signInSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFieldErrors(toFieldErrors(parsed.error));
      return;
    }

    startTransition(async () => {
      try {
        const result = await signInAction(parsed.data);

        if (!result.ok) {
          if (
            result.error.code === "VALIDATION_ERROR" &&
            result.error.fieldErrors &&
            Object.keys(result.error.fieldErrors).length > 0
          ) {
            const { _form, ...inputErrors } = result.error.fieldErrors;
            setFieldErrors(inputErrors);
            setFormError(_form?.[0] ?? null);
            return;
          }

          setFormError(result.error.message);
          return;
        }

        queryClient.clear();
        // El servidor valida cuenta y rol; puede exigir el cambio de contraseña inicial.
        toast.success(`¡Bienvenido, ${result.data.welcomeName}!`);
        setEmail("");
        setPassword("");
        router.push(result.data.redirectTo);
      } catch (error) {
        console.error("LoginForm request failed", {
          errorName: error instanceof Error ? error.name : "UnknownError",
        });
        setFormError(
          "No se pudo completar el inicio de sesión. Inténtalo nuevamente.",
        );
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4"
      noValidate
      aria-busy={isPending}
    >
      {formError && (
        <Alert variant="destructive">
          <AlertTitle>No pudimos iniciar sesión</AlertTitle>
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      <FieldGroup className="gap-4">
        <Field data-invalid={Boolean(fieldErrors.email?.length)}>
          <FieldLabel htmlFor="email">Correo electrónico</FieldLabel>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => updateField("email", event.target.value)}
            disabled={isPending}
            aria-invalid={Boolean(fieldErrors.email?.length)}
            aria-describedby={
              fieldErrors.email?.length ? "email-error" : undefined
            }
          />
          <FieldError id="email-error">{fieldErrors.email?.[0]}</FieldError>
        </Field>

        <Field data-invalid={Boolean(fieldErrors.password?.length)}>
          <FieldLabel htmlFor="password">Contraseña</FieldLabel>
          <InputGroup>
            <InputGroupInput
              id="password"
              type={isPasswordVisible ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(event) => updateField("password", event.target.value)}
              disabled={isPending}
              aria-invalid={Boolean(fieldErrors.password?.length)}
              aria-describedby={
                fieldErrors.password?.length ? "password-error" : undefined
              }
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-sm"
                aria-label={
                  isPasswordVisible
                    ? "Ocultar contraseña"
                    : "Mostrar contraseña"
                }
                aria-pressed={isPasswordVisible}
                disabled={isPending}
                onClick={() => setIsPasswordVisible((visible) => !visible)}
              >
                {isPasswordVisible ? (
                  <EyeSlashIcon aria-hidden="true" />
                ) : (
                  <EyeIcon aria-hidden="true" />
                )}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
          <FieldError id="password-error">
            {fieldErrors.password?.[0]}
          </FieldError>
        </Field>
      </FieldGroup>

      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? (
          <>
            <Spinner data-icon="inline-start" />
            Ingresando...
          </>
        ) : (
          "Ingresar"
        )}
      </Button>
    </form>
  );
}
