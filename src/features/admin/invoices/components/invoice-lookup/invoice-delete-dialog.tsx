import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { TrashIcon } from "@phosphor-icons/react";

type InvoiceDeleteDialogProps = {
  invoiceNumber: string;
  error: string | null;
  isOpen: boolean;
  isDeleting: boolean;
  onOpenChange: (open: boolean) => void;
  onDelete: () => void;
};

export function InvoiceDeleteDialog({
  invoiceNumber,
  error,
  isOpen,
  isDeleting,
  onOpenChange,
  onDelete,
}: InvoiceDeleteDialogProps) {
  return (
    <AlertDialog open={isOpen} onOpenChange={onOpenChange}>
      <Alert variant="destructive">
        <AlertTitle>Precaución: eliminar factura</AlertTitle>
        <AlertDescription className="flex flex-col items-start gap-3">
          <span>
            Se eliminarán permanentemente la factura <strong>{invoiceNumber}</strong> y su PDF. Esta acción
            no se puede deshacer.
          </span>
          <Button
            type="button"
            variant="destructive"
            disabled={isDeleting}
            onClick={() => onOpenChange(true)}
          >
            <TrashIcon data-icon="inline-start" />
            Eliminar factura
          </Button>
        </AlertDescription>
      </Alert>

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Eliminar esta factura?</AlertDialogTitle>
          <AlertDialogDescription>
            Se eliminarán la factura {invoiceNumber} y su archivo PDF del
            almacenamiento privado. No podrás recuperar estos datos.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            type="button"
            variant="destructive"
            disabled={isDeleting}
            onClick={onDelete}
          >
            {isDeleting ? (
              <>
                <Spinner data-icon="inline-start" />
                Eliminando...
              </>
            ) : (
              <>
                <TrashIcon data-icon="inline-start" />
                Confirmar eliminación
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
