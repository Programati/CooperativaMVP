import { useRef, useState, useTransition } from "react";
import { FloppyDiskIcon } from "@phosphor-icons/react";
import { toast } from "sonner";

import { updateUserAction } from "@/actions/users/updateUser.action";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { UserDetail } from "@/core/types/users/getUser.types";
import { useResetFormStateOnNavigation } from "@/hooks/use-reset-form-state-on-navigation";
import { useFocusFirstInvalidField } from "@/hooks/use-focus-first-invalid-field";

type UserProfileFormProps = {
  user: UserDetail;
  onActionErrorChange: (error: string | null) => void;
  onMutationSuccess: () => Promise<void>;
};

export function UserProfileForm({
  user,
  onActionErrorChange,
  onMutationSuccess,
}: UserProfileFormProps) {
  const [isPendingUpdate, startUpdateTransition] = useTransition();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstInvalidField(formRef, Object.keys(fieldErrors).length > 0);
  const [email, setEmail] = useState(user.email);
  const [name, setName] = useState(user.name);
  const [lastName, setLastName] = useState(user.lastName);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [memberNumber, setMemberNumber] = useState(
    user.member?.memberNumber ?? "",
  );
  const [documentNumber, setDocumentNumber] = useState(
    user.member?.documentNumber ?? "",
  );

  useResetFormStateOnNavigation(() => {
    setFieldErrors({});
  });

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onActionErrorChange(null);
    setFieldErrors({});

    startUpdateTransition(async () => {
      const result = await updateUserAction({
        userId: user.id,
        email,
        name,
        lastName,
        phone: phone.trim() === "" ? null : phone,
        ...(user.member
          ? {
              member: {
                memberNumber,
                documentNumber,
              },
            }
          : {}),
      });

      if (!result.ok) {
        if (result.error.fieldErrors) {
          setFieldErrors(result.error.fieldErrors);
        }
        onActionErrorChange(result.error.message);
        return;
      }

      await onMutationSuccess();
      toast.success(result.message ?? "Usuario actualizado correctamente.");
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Editar datos del usuario</CardTitle>
        <CardDescription>
          Modifica el nombre, apellido o teléfono de contacto de la cuenta.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col gap-6">
          <FieldGroup>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field data-invalid={Boolean(fieldErrors.name?.length) || undefined}>
                <FieldLabel htmlFor="user-name">Nombre</FieldLabel>
                <Input
                  id="user-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.name?.length)}
                  disabled={isPendingUpdate}
                  required
                />
                {fieldErrors.name?.[0] ? (
                  <FieldError>{fieldErrors.name[0]}</FieldError>
                ) : null}
              </Field>

              <Field
                data-invalid={
                  Boolean(fieldErrors.lastName?.length) || undefined
                }
              >
                <FieldLabel htmlFor="user-last-name">Apellido</FieldLabel>
                <Input
                  id="user-last-name"
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.lastName?.length)}
                  disabled={isPendingUpdate}
                  required
                />
                {fieldErrors.lastName?.[0] ? (
                  <FieldError>{fieldErrors.lastName[0]}</FieldError>
                ) : null}
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                data-invalid={Boolean(fieldErrors.email?.length) || undefined}
              >
                <FieldLabel htmlFor="user-email">Correo electrónico</FieldLabel>
                <Input
                  id="user-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.email?.length)}
                  disabled={isPendingUpdate}
                  required
                />
                {fieldErrors.email?.[0] ? (
                  <FieldError>{fieldErrors.email[0]}</FieldError>
                ) : null}
              </Field>

              <Field
                data-invalid={Boolean(fieldErrors.phone?.length) || undefined}
              >
                <FieldLabel htmlFor="user-phone">Teléfono</FieldLabel>
                <Input
                  id="user-phone"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="Opcional"
                  aria-invalid={Boolean(fieldErrors.phone?.length)}
                  disabled={isPendingUpdate}
                />
                {fieldErrors.phone?.[0] ? (
                  <FieldError>{fieldErrors.phone[0]}</FieldError>
                ) : null}
              </Field>
            </div>

            {user.member ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  data-invalid={
                    Boolean(fieldErrors["member.memberNumber"]?.length) ||
                    undefined
                  }
                >
                  <FieldLabel htmlFor="user-member-number">
                    Número de socio
                  </FieldLabel>
                  <Input
                    id="user-member-number"
                    value={memberNumber}
                    onChange={(event) => setMemberNumber(event.target.value)}
                    aria-invalid={Boolean(
                      fieldErrors["member.memberNumber"]?.length,
                    )}
                    disabled={isPendingUpdate}
                    required
                  />
                  {fieldErrors["member.memberNumber"]?.[0] ? (
                    <FieldError>
                      {fieldErrors["member.memberNumber"][0]}
                    </FieldError>
                  ) : null}
                </Field>

                <Field
                  data-invalid={
                    Boolean(fieldErrors["member.documentNumber"]?.length) ||
                    undefined
                  }
                >
                  <FieldLabel htmlFor="user-document-number">
                    Documento
                  </FieldLabel>
                  <Input
                    id="user-document-number"
                    value={documentNumber}
                    onChange={(event) =>
                      setDocumentNumber(event.target.value)
                    }
                    aria-invalid={Boolean(
                      fieldErrors["member.documentNumber"]?.length,
                    )}
                    disabled={isPendingUpdate}
                    required
                  />
                  {fieldErrors["member.documentNumber"]?.[0] ? (
                    <FieldError>
                      {fieldErrors["member.documentNumber"][0]}
                    </FieldError>
                  ) : null}
                </Field>
              </div>
            ) : null}
          </FieldGroup>

          <div className="flex justify-end">
            <Button type="submit" disabled={isPendingUpdate}>
              {isPendingUpdate ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <FloppyDiskIcon data-icon="inline-start" />
              )}
              Guardar cambios
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
