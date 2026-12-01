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
      "Busca una factura por su número para consultar sus datos, descargar el PDF o eliminarla.",
  },
  create: {
    href: "/admin/invoices/create",
    label: "Registrar factura",
    description:
      "Asocia un socio, número y período a la factura y carga su PDF privado de hasta 10 MiB.",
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
      "Registra facturas y consulta sus datos y archivos PDF privados.",
    actions: Object.values(INVOICE_ACTIONS),
  },
] as const;
