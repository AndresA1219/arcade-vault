"use server";

import { Resend } from "resend";
import { CONTACT_LIMITS, type ContactInput, type ContactResult } from "./contact";

const EMAIL_FORMAT = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;

// La acción es un endpoint público: los datos pueden llegar con cualquier forma.
function clean(value: unknown, limit: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text && text.length <= limit ? text : null;
}

export async function sendContactMessage(
  input: ContactInput,
): Promise<ContactResult> {
  // Un bot que rellena el honeypot recibe el mismo éxito que una persona.
  if (input?.website) return { ok: true };

  const name = clean(input?.name, CONTACT_LIMITS.name);
  const email = clean(input?.email, CONTACT_LIMITS.email);
  const msg = clean(input?.msg, CONTACT_LIMITS.msg);
  if (!name || !email || !msg || !EMAIL_FORMAT.test(email)) {
    return { ok: false };
  }

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!apiKey || !to) {
    console.error("Contacto: faltan RESEND_API_KEY o CONTACT_TO_EMAIL.");
    return { ok: false };
  }

  try {
    // El SDK no lanza cuando la API rechaza el envío: devuelve `error`.
    const { error } = await new Resend(apiKey).emails.send({
      from: "Arcade Vault <onboarding@resend.dev>",
      to,
      replyTo: email,
      subject: `Arcade Vault · Mensaje de ${name.replace(/[\r\n]+/g, " ")}`,
      text: `Nombre: ${name}\nCorreo: ${email}\n\n${msg}`,
    });
    if (error) {
      console.error("Contacto: Resend rechazó el envío.", error);
      return { ok: false };
    }
    return { ok: true };
  } catch (cause) {
    console.error("Contacto: no se pudo llamar a Resend.", cause);
    return { ok: false };
  }
}
