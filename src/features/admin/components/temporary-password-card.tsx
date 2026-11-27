"use client";

import { useRef, useState } from "react";
import { CheckCircleIcon, CopySimpleIcon } from "@phosphor-icons/react";
import { toast } from "sonner";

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
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type TemporaryPasswordCardProps = {
  email: string;
  password: string;
  onCreateAnother: () => void;
};

export function TemporaryPasswordCard({
  email,
  password,
  onCreateAnother,
}: TemporaryPasswordCardProps) {
  const [isCopied, setIsCopied] = useState(false);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  async function copyPassword() {
    if (!navigator.clipboard?.writeText) {
      passwordInputRef.current?.select();
      toast.error(
        "El navegador no permite copiar automáticamente. Selecciona la contraseña para copiarla.",
      );
      return;
    }

    try {
      await navigator.clipboard.writeText(password);
      setIsCopied(true);
      toast.success("Contraseña copiada. Ya puedes compartirla por un canal seguro.");
    } catch {
      passwordInputRef.current?.select();
      toast.error(
        "No se pudo copiar la contraseña. Selecciónala para copiarla manualmente.",
      );
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Cuenta creada correctamente</CardTitle>
        <CardDescription>
          Comparte la contraseña temporal con el usuario por un canal seguro.
          Se le pedirá cambiarla en su primer acceso.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="created-user-email">
              Correo de la cuenta
            </FieldLabel>
            <Input
              id="created-user-email"
              value={email}
              readOnly
              autoComplete="off"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="temporary-password">
              Contraseña temporal
            </FieldLabel>
            <Input
              ref={passwordInputRef}
              id="temporary-password"
              type="text"
              value={password}
              readOnly
              autoComplete="off"
              spellCheck={false}
              className="select-all font-mono tracking-wider"
            />
            <FieldDescription>
              Esta clave solo se muestra ahora. Cópiala antes de salir de esta
              pantalla.
            </FieldDescription>
          </Field>
        </FieldGroup>
      </CardContent>
      <CardFooter className="flex-col items-stretch gap-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          onClick={copyPassword}
          className="w-full sm:w-auto"
        >
          {isCopied ? (
            <CheckCircleIcon data-icon="inline-start" weight="regular" />
          ) : (
            <CopySimpleIcon data-icon="inline-start" weight="regular" />
          )}
          {isCopied ? "Contraseña copiada" : "Copiar contraseña"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onCreateAnother}
          className="w-full sm:w-auto"
        >
          Crear otro usuario
        </Button>
      </CardFooter>
    </Card>
  );
}
