# HU-PORTAL-001 — Consultar mi perfil

> Estado: Implementada en el código; pendiente verificación de extremo a extremo con Supabase.

## Historia

Como **socio**, quiero **consultar mis datos personales y de membresía**, para **verificar la información registrada por la cooperativa**.

## Criterios de aceptación

1. La ruta `/portal/profile` requiere una sesión de socio; redirige a login, al cambio obligatorio de contraseña o al inicio correspondiente según sesión y rol.
2. La consulta solo devuelve los datos del perfil y membresía asociados al usuario autenticado; RLS mantiene el aislamiento por usuario.
3. La página muestra nombre, apellido, correo, teléfono (o `No informado`), número de socio, documento y estado de membresía.
4. Los datos se presentan como solo lectura; la edición queda a cargo de administración.
5. Ante un fallo de consulta se muestra un mensaje de error y no se presenta un resultado exitoso.

## Fuera de alcance

- Editar datos personales, correo o membresía.
- Consultar o descargar facturas (HU-FACTURAS-004).

## Referencias

- Contrato: [`Contrato_getMemberProfile.md`](../../Contratos/member/Contrato_getMemberProfile.md).
- Módulo: [`Contrato_member.md`](../../Contratos/member/Contrato_member.md).
- Página: [`src/app/portal/profile/page.tsx`](../../../src/app/portal/profile/page.tsx).

## Verificación

| Criterio | Cómo se verificó | Resultado | Fecha |
| -------- | ---------------- | --------- | ----- |
| 1–5 | Código implementado; pendiente verificación con Supabase | Parcial | — |
