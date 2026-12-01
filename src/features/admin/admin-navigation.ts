export const USER_ACTIONS = {
  list: {
    href: "/admin/users",
    label: "Consultar usuarios",
    description:
      "Consulta cuentas, combina filtros por rol y estado, y cambia el acceso sin eliminar los datos.",
  },
  create: {
    href: "/admin/users/create",
    label: "Registrar usuario",
    description:
      "Crea una cuenta de administrador o socio desde un único formulario. La contraseña temporal se muestra al finalizar para copiarla y compartirla.",
  },
} as const;

export const INVOICE_ACTIONS = {
  list: {
    href: "/admin/invoices",
    label: "Consultar facturas",
    description:
      "Aquí iría el listado de facturas con acceso a sus datos y a la descarga segura del PDF.",
  },
  create: {
    href: "/admin/invoices/create",
    label: "Registrar factura",
    description:
      "Asocia un socio, número y período a la factura y carga su PDF privado de hasta 10 MiB.",
  },
  edit: {
    href: "/admin/invoices/edit",
    label: "Editar factura",
    description:
      "Aquí iría la edición del número, período y archivo PDF. La factura conserva el socio asociado.",
  },
  delete: {
    href: "/admin/invoices/delete",
    label: "Eliminar factura",
    description:
      "Aquí iría la eliminación de la factura y de su PDF en el almacenamiento privado.",
    destructive: true,
  },
  download: {
    href: "/admin/invoices/download",
    label: "Descargar PDF",
    description:
      "Aquí iría la descarga autorizada del PDF privado asociado a una factura.",
  },
} as const;

export const ADMIN_SECTIONS = [
  {
    label: "Usuarios",
    description: "Consulta y administra cuentas de usuarios.",
    actions: Object.values(USER_ACTIONS),
  },
  {
    label: "Facturas",
    description:
      "Consulta y gestión de facturas y de sus archivos PDF privados.",
    actions: Object.values(INVOICE_ACTIONS),
  },
] as const;
