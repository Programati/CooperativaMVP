export type UserDetailRole = {
  code: string;
  name: string;
};

export type UserDetailMember = {
  id: string;
  memberNumber: string;
  documentNumber: string;
  isActive: boolean;
};

export type UserDetail = {
  id: string;
  name: string;
  lastName: string;
  email: string;
  phone: string | null;
  status: "pending" | "active" | "inactive";
  roles: UserDetailRole[];
  // Presente solo si quien consulta tiene permiso members.manage.
  member?: UserDetailMember | null;
};
