import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";

type InvoiceLookupFeedbackProps = {
  submittedNumber: string | null;
  isFetching: boolean;
  isError: boolean;
  lookupError: { code: string; message: string } | null;
};

export function InvoiceLookupFeedback({
  submittedNumber,
  isFetching,
  isError,
  lookupError,
}: InvoiceLookupFeedbackProps) {
  return (
    <>
      {submittedNumber && isFetching && (
        <div
          className="flex items-center gap-2 text-sm text-muted-foreground"
          role="status"
        >
          <Spinner />
          Consultando factura...
        </div>
      )}

      {submittedNumber && isError && (
        <Alert variant="destructive">
          <AlertTitle>No se pudo consultar la factura</AlertTitle>
          <AlertDescription>
            No se pudo completar la consulta. Inténtalo nuevamente.
          </AlertDescription>
        </Alert>
      )}

      {lookupError && !isFetching && (
        <Alert
          variant={lookupError.code === "NOT_FOUND" ? "default" : "destructive"}
        >
          <AlertTitle>
            {lookupError.code === "NOT_FOUND"
              ? "Factura no encontrada"
              : "No se pudo consultar la factura"}
          </AlertTitle>
          <AlertDescription>
            {lookupError.code === "NOT_FOUND"
              ? `No existe una factura con el número ${submittedNumber}.`
              : lookupError.message}
          </AlertDescription>
        </Alert>
      )}
    </>
  );
}
