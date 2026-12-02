# Módulo member — Portal del socio

## Actions

| Operación | Action | Contrato |
| --------- | ------ | -------- |
| Consultar perfil propio | `getMemberProfileAction` | [`Contrato_getMemberProfile.md`](./Contrato_getMemberProfile.md) |
| Consultar facturas propias | `getMemberInvoicesAction` | [`Contrato_getMemberInvoices.md`](../invoices/Contrato_getMemberInvoices.md) |
| Descargar factura propia | `downloadMemberInvoiceAction` | [`Contrato_downloadMemberInvoice.md`](../invoices/Contrato_downloadMemberInvoice.md) |

## Historias

- Portal de perfil: [`HU_consultar_perfil.md`](../../Historias_de_usuarios/portal/HU_consultar_perfil.md).
- Portal de facturas: [`HU_portal_facturas.md`](../../Historias_de_usuarios/facturas/HU_portal_facturas.md).

## Acceso

Las Actions validan sesión y rol de socio en servidor. Las consultas se ejecutan con el cliente autenticado y las políticas RLS limitan el acceso a los datos del propio socio.
