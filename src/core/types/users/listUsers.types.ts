export type UserListItem = {
  id: string;
  name: string;
  lastName: string;
  email: string;
  roles: { code: string; name: string }[];
  status: "pending" | "active" | "inactive";
};
