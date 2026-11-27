import { redirect } from "next/navigation";

export default function CreateMemberPage() {
  redirect("/admin/users/create");
}
