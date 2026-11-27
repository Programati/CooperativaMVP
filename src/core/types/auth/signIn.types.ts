// Destino de cada rol tras iniciar sesión. El acceso se define por rol (roles.code).
export const ROLE_HOME = {
  admin: "/admin",
  member: "/portal",
} as const;

export type RoleCode = keyof typeof ROLE_HOME;

export type SignInData = {
  redirectTo: (typeof ROLE_HOME)[RoleCode] | "/cambiar-contrasena";
  welcomeName: string;
};
