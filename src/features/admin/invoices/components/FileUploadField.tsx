"use client";

import { CheckCircleIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { FieldErrors } from "@/core/types/action-result";

interface FileUploadFieldProps {
  selectedFile: File | null;
  isFormBusy: boolean;
  isExtractingPdf: boolean;
  fieldErrors: FieldErrors;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onClickSelectFile: () => void;
}

export function FileUploadField({
  selectedFile,
  isFormBusy,
  isExtractingPdf,
  fieldErrors,
  fileInputRef,
  onFileChange,
  onClickSelectFile,
}: FileUploadFieldProps) {
  const fileError = fieldErrors.file?.[0];

  return (
    <Field data-invalid={Boolean(fileError)} className="max-w-2xl">
      <FieldLabel htmlFor="create-invoice-file">Archivo PDF</FieldLabel>
      <Input
        ref={fileInputRef}
        id="create-invoice-file"
        name="file"
        type="file"
        accept="application/pdf,.pdf"
        required
        disabled={isFormBusy}
        aria-invalid={Boolean(fileError)}
        tabIndex={-1}
        className="sr-only"
        onChange={onFileChange}
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button
          type="button"
          variant="outline"
          className="w-full sm:w-auto"
          disabled={isFormBusy}
          aria-label={
            selectedFile ? "Cambiar archivo PDF" : "Seleccionar archivo PDF"
          }
          onClick={onClickSelectFile}
        >
          <UploadSimpleIcon data-icon="inline-start" />
          {selectedFile ? "Cambiar PDF" : "Seleccionar PDF"}
        </Button>
        {selectedFile ? (
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Badge variant="success">
              <CheckCircleIcon data-icon="inline-start" />
              PDF cargado
            </Badge>
            <span
              className="max-w-full truncate text-sm text-muted-foreground"
              title={selectedFile.name}
            >
              {selectedFile.name}
            </span>
          </div>
        ) : (
          <span className="text-sm text-muted-foreground">
            Ningún PDF seleccionado
          </span>
        )}
        {isExtractingPdf && (
          <div
            className="flex items-center gap-2 text-sm text-muted-foreground"
            role="status"
          >
            <Spinner />
            Analizando el PDF...
          </div>
        )}
      </div>
      <FieldDescription>
        PDF de hasta 10 MiB. El archivo se guarda en almacenamiento privado.
      </FieldDescription>
      <FieldError>{fileError}</FieldError>
    </Field>
  );
}
