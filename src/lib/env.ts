import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
});

// Las variables NEXT_PUBLIC_* deben leerse de forma literal para que Next.js las inyecte en el cliente.
const parsed = publicEnvSchema.safeParse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
});

if (!parsed.success) {
  throw new Error(
    `Variables de entorno públicas inválidas: ${parsed.error.issues
      .map((i) => i.path.join("."))
      .join(", ")}`,
  );
}

export const env = parsed.data;

// Validación perezosa: solo se evalúa al llamarla, y únicamente en el servidor.
export function getServiceRoleKey(): string {
  if (typeof window !== "undefined") {
    throw new Error("getServiceRoleKey() solo puede usarse en el servidor");
  }
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) {
    throw new Error("Falta la variable SUPABASE_SERVICE_ROLE_KEY");
  }
  return key;
}
