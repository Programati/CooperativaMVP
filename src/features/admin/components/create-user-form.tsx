"use client";

import { useRef, useState, useTransition, type SubmitEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  CheckCircleIcon,
  UserCircleIcon,
  UserPlusIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";

import { createUserAction } from "@/actions/users/createUser.action";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { toFieldErrors } from "@/core/errors/zod-field-errors";
import {
  createUserSchema,
  type CreateUserInput,
} from "@/core/schemas/users/createUser.schema";
import type { FieldErrors } from "@/core/types/action-result";
import { TemporaryPasswordCard } from "@/features/admin/components/temporary-password-card";
import { adminUserQueryKeys } from "@/features/admin/users/queries";
import { useResetFormStateOnNavigation } from "@/hooks/use-reset-form-state-on-navigation";
import { useFocusFirstInvalidField } from "@/hooks/use-focus-first-invalid-field";

type UserRole = CreateUserInput["role"];

type UserFormValues = {
  email: string;
  name: string;
  lastName: string;
  phone: string;
  memberNumber: string;
  documentNumber: string;
};

const INITIAL_VALUES: UserFormValues = {
  email: "",
  name: "",
  lastName: "",
  phone: "",
  memberNumber: "",
  documentNumber: "",
};

export function CreateUserForm() {
  return <CreateUserFormContent />;
}

function CreateUserFormContent() {
  const queryClient = useQueryClient();
  const [role, setRole] = useState<UserRole>("admin");
  const [values, setValues] = useState(INITIAL_VALUES);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstInvalidField(formRef, Object.keys(fieldErrors).length > 0);
  const [createdUser, setCreatedUser] = useState<{
    email: string;
    temporaryPassword: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();
  const resetAfterCreateRef = useRef(false);

  useResetFormStateOnNavigation(() => {
    setFieldErrors({});
    if (resetAfterCreateRef.current) {
      resetAfterCreateRef.current = false;
      setRole("admin");
      setValues(INITIAL_VALUES);
      setCreatedUser(null);
    }
  });

  function updateField(field: keyof UserFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function updateRole(nextValues: string[]) {
    const nextRole = nextValues[0];
    if (nextRole !== "admin" && nextRole !== "member") return;

    setRole(nextRole);
    if (nextRole === "admin") {
      setFieldErrors((current) => {
        const next = { ...current };
        delete next["member.memberNumber"];
        delete next["member.documentNumber"];
        return next;
      });
    }
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const input: CreateUserInput =
      role === "admin"
        ? {
            role,
            email: values.email,
            name: values.name,
            lastName: values.lastName,
            phone: values.phone,
          }
        : {
            role,
            email: values.email,
            name: values.name,
            lastName: values.lastName,
            phone: values.phone,
            member: {
              memberNumber: values.memberNumber,
              documentNumber: values.documentNumber,
            },
          };

    const parsed = createUserSchema.safeParse(input);
    if (!parsed.success) {
      setFieldErrors(toFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    startTransition(async () => {
      try {
        const result = await createUserAction(parsed.data);

        if (!result.ok) {
          setFieldErrors(result.error.fieldErrors ?? {});
          if (result.error.code !== "VALIDATION_ERROR") {
            toast.error(result.error.message);
          }
          return;
        }

        await queryClient.invalidateQueries({
          queryKey: adminUserQueryKeys.lists(),
        });
        resetAfterCreateRef.current = true;
        setCreatedUser({
          email: parsed.data.email,
          temporaryPassword: result.data.temporaryPassword,
        });
        toast.success(
          "Usuario creado. La contraseña temporal está lista para copiar.",
        );
      } catch (error) {
        console.error("CreateUserForm request failed", {
          errorName: error instanceof Error ? error.name : "UnknownError",
        });
        toast.error("No se pudo completar el alta. Inténtalo nuevamente.");
      }
    });
  }

  function handleCreateAnother() {
    resetAfterCreateRef.current = false;
    setValues(INITIAL_VALUES);
    setRole("admin");
    setFieldErrors({});
    setCreatedUser(null);
  }

  if (createdUser) {
    return (
      <TemporaryPasswordCard
        email={createdUser.email}
        password={createdUser.temporaryPassword}
        onCreateAnother={handleCreateAnother}
      />
    );
  }

  const emailError = fieldErrors.email?.[0];
  const nameError = fieldErrors.name?.[0];
  const lastNameError = fieldErrors.lastName?.[0];
  const phoneError = fieldErrors.phone?.[0];
  const memberNumberError = fieldErrors["member.memberNumber"]?.[0];
  const documentNumberError = fieldErrors["member.documentNumber"]?.[0];
  const formError = fieldErrors._form?.[0];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Datos de la cuenta</CardTitle>
        <CardDescription>
          Selecciona un único rol. Los datos de afiliación se solicitan solo
          para las cuentas de socios.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form ref={formRef} id="create-user-form" onSubmit={handleSubmit} noValidate>
          <FieldGroup className="gap-6">
            {formError && <FieldError>{formError}</FieldError>}

            <FieldSet>
              <FieldLegend variant="label">Tipo de cuenta</FieldLegend>
              <ToggleGroup
                aria-label="Tipo de cuenta"
                value={[role]}
                onValueChange={updateRole}
                variant="outline"
                spacing={2}
                className="w-full flex-col sm:flex-row"
                disabled={isPending}
              >
                <ToggleGroupItem
                  value="admin"
                  className="h-auto min-h-14 w-full min-w-0 flex-1 justify-start whitespace-normal sm:w-auto cursor-pointer aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:ring-1 aria-pressed:ring-primary/30"
                >
                  <UserCircleIcon data-icon="inline-start" weight="regular" />
                  <span className="flex flex-col items-start gap-0.5 text-left">
                    <span>Administrador</span>
                    <span className="text-xs font-normal text-muted-foreground">
                      Gestiona la cooperativa
                    </span>
                  </span>
                  {role === "admin" && (
                    <CheckCircleIcon
                      aria-hidden="true"
                      className="ml-auto text-primary"
                      data-icon="inline-end"
                      weight="fill"
                    />
                  )}
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="member"
                  className="h-auto min-h-14 w-full min-w-0 flex-1 justify-start whitespace-normal sm:w-auto cursor-pointer aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:ring-1 aria-pressed:ring-primary/30"
                >
                  <UsersThreeIcon data-icon="inline-start" weight="regular" />
                  <span className="flex flex-col items-start gap-0.5 text-left">
                    <span>Socio</span>
                    <span className="text-xs font-normal text-muted-foreground">
                      Accede a sus facturas
                    </span>
                  </span>
                  {role === "member" && (
                    <CheckCircleIcon
                      aria-hidden="true"
                      className="ml-auto text-primary"
                      data-icon="inline-end"
                      weight="fill"
                    />
                  )}
                </ToggleGroupItem>
              </ToggleGroup>
            </FieldSet>

            <FieldSet>
              <FieldLegend variant="label">Datos personales</FieldLegend>
              <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  data-invalid={Boolean(emailError)}
                  className="sm:col-span-2"
                >
                  <FieldLabel htmlFor="create-user-email">
                    Correo electrónico
                  </FieldLabel>
                  <Input
                    id="create-user-email"
                    type="email"
                    autoComplete="email"
                    value={values.email}
                    onChange={(event) =>
                      updateField("email", event.target.value)
                    }
                    disabled={isPending}
                    aria-invalid={Boolean(emailError)}
                  />
                  <FieldError>{emailError}</FieldError>
                </Field>

                <Field data-invalid={Boolean(nameError)}>
                  <FieldLabel htmlFor="create-user-name">Nombre</FieldLabel>
                  <Input
                    id="create-user-name"
                    autoComplete="given-name"
                    maxLength={50}
                    value={values.name}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                    disabled={isPending}
                    aria-invalid={Boolean(nameError)}
                  />
                  <FieldError>{nameError}</FieldError>
                </Field>

                <Field data-invalid={Boolean(lastNameError)}>
                  <FieldLabel htmlFor="create-user-last-name">
                    Apellido
                  </FieldLabel>
                  <Input
                    id="create-user-last-name"
                    autoComplete="family-name"
                    maxLength={50}
                    value={values.lastName}
                    onChange={(event) =>
                      updateField("lastName", event.target.value)
                    }
                    disabled={isPending}
                    aria-invalid={Boolean(lastNameError)}
                  />
                  <FieldError>{lastNameError}</FieldError>
                </Field>

                <Field data-invalid={Boolean(phoneError)}>
                  <FieldLabel htmlFor="create-user-phone">
                    Teléfono{" "}
                    <span className="font-normal text-muted-foreground">
                      (opcional)
                    </span>
                  </FieldLabel>
                  <Input
                    id="create-user-phone"
                    type="tel"
                    autoComplete="tel"
                    maxLength={30}
                    value={values.phone}
                    onChange={(event) =>
                      updateField("phone", event.target.value)
                    }
                    disabled={isPending}
                    aria-invalid={Boolean(phoneError)}
                  />
                  <FieldError>{phoneError}</FieldError>
                </Field>
              </FieldGroup>
            </FieldSet>

            {role === "member" && (
              <FieldSet>
                <FieldLegend variant="label">Datos del socio</FieldLegend>
                <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field data-invalid={Boolean(memberNumberError)}>
                    <FieldLabel htmlFor="create-user-member-number">
                      Número de socio
                    </FieldLabel>
                    <Input
                      id="create-user-member-number"
                      maxLength={30}
                      value={values.memberNumber}
                      onChange={(event) =>
                        updateField("memberNumber", event.target.value)
                      }
                      disabled={isPending}
                      aria-invalid={Boolean(memberNumberError)}
                    />
                    <FieldError>{memberNumberError}</FieldError>
                  </Field>

                  <Field data-invalid={Boolean(documentNumberError)}>
                    <FieldLabel htmlFor="create-user-document-number">
                      Documento
                    </FieldLabel>
                    <Input
                      id="create-user-document-number"
                      autoComplete="off"
                      maxLength={20}
                      value={values.documentNumber}
                      onChange={(event) =>
                        updateField("documentNumber", event.target.value)
                      }
                      disabled={isPending}
                      aria-invalid={Boolean(documentNumberError)}
                    />
                    <FieldError>{documentNumberError}</FieldError>
                  </Field>
                </FieldGroup>
              </FieldSet>
            )}
          </FieldGroup>
        </form>
      </CardContent>
      <CardFooter className="justify-end">
        <Button type="submit" form="create-user-form" disabled={isPending}>
          {isPending ? (
            <>
              <Spinner data-icon="inline-start" />
              Creando cuenta...
            </>
          ) : (
            <>
              <UserPlusIcon data-icon="inline-start" weight="regular" />
              Crear cuenta
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}
