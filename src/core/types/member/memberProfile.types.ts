export type MemberProfileData = {
  name: string;
  lastName: string;
  email: string;
  phone: string | null;
  member: {
    memberNumber: string;
    documentNumber: string;
    isActive: boolean;
  } | null;
};
