// Compartido por el formulario y la Server Action.
export type ContactInput = {
  name: string;
  email: string;
  msg: string;
  website: string; // honeypot: una persona lo deja vacío
};

export type ContactResult = { ok: true } | { ok: false };

export const CONTACT_LIMITS = { name: 80, email: 254, msg: 2000 };
