"use client";

import Link from "next/link";
import { SignInIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";

export function LoginLink() {
  return (
    <Button
      render={<Link href="/login" />}
      nativeButton={false}
      size="lg"
      className="gap-2"
    >
      <SignInIcon aria-hidden="true" className="size-4" weight="regular" />
      Iniciar sesión
    </Button>
  );
}
