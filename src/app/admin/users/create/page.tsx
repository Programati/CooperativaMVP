import { CreateUserForm } from "@/features/admin/components/create-user-form";

export default function CreateUserPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-lg font-semibold tracking-tight">
          Registrar usuario
        </h1>
        <p className="text-sm text-muted-foreground">
          Crea una cuenta de administrador o de socio desde un único lugar.
        </p>
      </header>
      <CreateUserForm />
    </div>
  );
}
