import { Suspense } from "react";
import { redirect } from "next/navigation";

import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/core/services/auth/getCurrentUser.service";
import { MemberProfile } from "@/features/member/components/member-profile";
import { ROLE_HOME } from "@/core/types/auth/signIn.types";

function MemberProfileFallback() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-52 w-full" />
      <Skeleton className="h-44 w-full" />
    </div>
  );
}

export default function MemberProfilePage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">Cuenta</p>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Mi perfil
        </h1>
        <p className="text-sm text-muted-foreground">
          Estos son los datos registrados para tu cuenta de socio.
        </p>
      </header>

      <Suspense fallback={<MemberProfileFallback />}>
        <MemberProfileContent />
      </Suspense>
    </div>
  );
}

async function MemberProfileContent() {
  const currentUserResult = await getCurrentUser();

  if (!currentUserResult.ok) {
    if (currentUserResult.code === "UNAUTHORIZED") redirect("/login");
    if (currentUserResult.code === "FORBIDDEN") redirect("/");
    throw new Error("No se pudo validar la sesión del socio.");
  }

  const user = currentUserResult.data;
  if (user.mustChangePassword) redirect("/cambiar-contrasena");
  if (user.role !== "member") redirect(ROLE_HOME[user.role]);

  return <MemberProfile viewerId={user.id} />;
}
