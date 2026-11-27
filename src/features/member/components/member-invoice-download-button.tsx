"use client";

import { DownloadSimpleIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";

export function MemberInvoiceDownloadButton() {
  return (
    <Button type="submit" size="sm" variant="outline">
      <DownloadSimpleIcon data-icon="inline-start" weight="regular" />
      Descargar PDF
    </Button>
  );
}
