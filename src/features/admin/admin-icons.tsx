"use client";

import {
  ArrowRightIcon,
  FileTextIcon,
  ReceiptIcon,
  UserPlusIcon,
  UsersThreeIcon,
  UploadSimpleIcon,
} from "@phosphor-icons/react";

import {
  ADMIN_SECTIONS,
  INVOICE_ACTIONS,
  USER_ACTIONS,
} from "@/features/admin/admin-navigation";

export const ADMIN_SECTIONS_WITH_ICONS = [
  {
    ...ADMIN_SECTIONS[0],
    icon: UserPlusIcon,
    actions: [
      { ...USER_ACTIONS.list, icon: UsersThreeIcon },
      { ...USER_ACTIONS.create, icon: UserPlusIcon },
    ],
  },
  {
    ...ADMIN_SECTIONS[1],
    icon: ReceiptIcon,
    actions: [
      { ...INVOICE_ACTIONS.list, icon: FileTextIcon },
      { ...INVOICE_ACTIONS.create, icon: UploadSimpleIcon },
    ],
  },
] as const;

export { ArrowRightIcon };
