import { useState } from "react";
import Link from "next/link";
import Form from "next/form";
import { useFormStatus } from "react-dom";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ListUsersInput } from "@/core/schemas/users/listUsers.schema";

type UsersFiltersProps = {
  filters: ListUsersInput;
  roleFilter: "all" | "admin" | "member";
  statusFilter: "all" | "pending" | "active" | "inactive";
};

const ROLE_FILTER_ITEMS = [
  { value: "all", label: "Todos los roles" },
  { value: "admin", label: "Administradores" },
  { value: "member", label: "Socios" },
] as const;

const STATUS_FILTER_ITEMS = [
  { value: "active", label: "Activos" },
  { value: "inactive", label: "Dados de baja" },
  { value: "pending", label: "Pendientes" },
  { value: "all", label: "Todos los estados" },
] as const;

export function UsersFilters({
  filters,
  roleFilter: initialRoleFilter,
  statusFilter: initialStatusFilter,
}: UsersFiltersProps) {
  const [roleFilter, setRoleFilter] = useState(initialRoleFilter);
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);

  return (
    <Form
      action="/admin/users"
      className="flex flex-col gap-4 border-b pb-5"
    >
      <FieldGroup className="grid gap-4 md:grid-cols-2 xl:grid-cols-[minmax(14rem,2fr)_minmax(10rem,1fr)_minmax(10rem,1fr)]">
        <Field>
          <FieldLabel htmlFor="users-search">Buscar usuario</FieldLabel>
          <Input
            id="users-search"
            name="search"
            type="search"
            maxLength={100}
            defaultValue={filters.search}
            placeholder="Nombre, apellido o correo"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="users-role-filter">Rol</FieldLabel>
          <Select
            items={ROLE_FILTER_ITEMS}
            value={roleFilter}
            onValueChange={(value) => {
              if (value) setRoleFilter(value);
            }}
          >
            <SelectTrigger id="users-role-filter" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {ROLE_FILTER_ITEMS.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <input type="hidden" name="roleCode" value={roleFilter} />
        </Field>

        <Field>
          <FieldLabel htmlFor="users-status-filter">Estado de cuenta</FieldLabel>
          <Select
            items={STATUS_FILTER_ITEMS}
            value={statusFilter}
            onValueChange={(value) => {
              if (value) setStatusFilter(value);
            }}
          >
            <SelectTrigger id="users-status-filter" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {STATUS_FILTER_ITEMS.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <input type="hidden" name="status" value={statusFilter} />
        </Field>
      </FieldGroup>

      <div className="flex flex-wrap gap-2">
        <ApplyFiltersButton />
        <Button
          render={<Link href="/admin/users" />}
          nativeButton={false}
          variant="outline"
        >
          Limpiar
        </Button>
      </div>
    </Form>
  );
}

function ApplyFiltersButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} aria-busy={pending}>
      {pending ? (
        <>
          <Spinner data-icon="inline-start" />
          Aplicando filtros...
        </>
      ) : (
        <>
          <MagnifyingGlassIcon data-icon="inline-start" weight="regular" />
          Aplicar filtros
        </>
      )}
    </Button>
  );
}
