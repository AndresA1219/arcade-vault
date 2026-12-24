# SPEC 03 — Acerca de y formulario de contacto

> **Status:** aprobado 
> **Depends on:** SPEC 02
> **Date:** 2026-12-24
> **Objective:** Añadir la pantalla "Acerca de" en `/about`, idéntica al template `references/templates/home-about/`, con un formulario de contacto que envía el mensaje al equipo por correo usando Resend.

---

## Por qué existe esta spec

La SPEC 02 dejó fuera "Acerca de", su formulario y su link en el nav. En el template el envío es simulado; aquí es real, así que aparecen dos estados que el diseño no tiene: enviando y error.

Como los nombres de `references/templates/home-about/` están cruzados (ver SPEC 02), las fuentes son:

- Componente: el archivo `download (1) (1)`, que es `about.jsx`.
- Estilos: el `<style>` de `<script type="__bundler/template">` dentro de `nav (1).jsx`, sección `ABOUT PAGE`.
- Nav: `home (1).jsx`, que es `nav.jsx`.

---

## Scope

**In:**

- Página `/about` con las secciones del template: hero con misión y 3 destacados, divisor de píxeles y contacto (introducción, 3 indicadores y formulario).
- Envío real del formulario con Resend, desde una Server Action.
- Solo un correo al equipo, con `Reply-To` al correo del visitante.
- Estados del formulario: reposo, validación fallida (sacudida), enviando, éxito (terminal verde) y error (terminal roja).
- Honeypot, longitudes máximas y validación en el servidor.
- Link "Acerca de" en el nav (escritorio y panel móvil).
- Estilos de "Acerca de" en `app/globals.css`.
- Revelado al hacer scroll y movimiento reducido, como en la landing.
- `.env.example` con las variables necesarias.

**Out of scope (para futuras specs):**

- Correo de confirmación al visitante.
- Dominio propio verificado en Resend.
- Límite de envíos por IP o usuario, y captcha.
- Guardar los mensajes recibidos.
- Plantillas HTML de correo (se envía texto plano).
- Rellenar el formulario con los datos de la sesión.
- Cambios de diseño o de textos respecto al template.
- Configurar las variables en un despliegue.

---

## Data model

```ts
// app/about/contact.ts — compartido por el formulario y la acción
export type ContactInput = {
  name: string;
  email: string;
  msg: string;
  website: string; // honeypot: una persona lo deja vacío
};
export type ContactResult = { ok: true } | { ok: false };
export const CONTACT_LIMITS = { name: 80, email: 254, msg: 2000 };

// app/about/actions.ts  ("use server")
export async function sendContactMessage(input: ContactInput): Promise<ContactResult>;
```

Variables de entorno (solo servidor, sin prefijo `NEXT_PUBLIC_`):

| Variable | Uso |
| --- | --- |
| `RESEND_API_KEY` | API key de Resend. |
| `CONTACT_TO_EMAIL` | Destinatario. Con `onboarding@resend.dev` debe ser el correo de la cuenta de Resend. |

Correo enviado:

- `from`: `Arcade Vault <onboarding@resend.dev>`
- `to`: `CONTACT_TO_EMAIL`
- `replyTo`: el correo del visitante
- `subject`: `Arcade Vault · Mensaje de {name}` (sin saltos de línea)
- `text`: nombre, correo y mensaje

No se persiste nada.

---

## Implementation plan

Cada paso deja la app compilando y navegable. Antes de escribir código de Next.js, leer la guía relevante en `node_modules/next/dist/docs/` (en especial la de Server Actions / Server Functions). Para la interfaz, usar `/frontend-design` (según `CLAUDE.md`) sin apartarse del template.

1. **Extraer el template.** Guardar `references/templates/home-about/about.jsx` (copia de `download (1) (1)`) y `about.css` (sección `ABOUT PAGE`). Los archivos originales no se tocan. Verificación: ambos se leen como texto plano.
2. **Estilos.** Añadir a `app/globals.css` las reglas de `about.css`, con sus `@media` y `@keyframes`, sin redefinir clases que ya existan. Verificación: las pantallas anteriores se ven igual.
3. **Página y formulario simulado.** Crear:
   - `app/about/page.tsx` (Server Component, `metadata.title` "Acerca de").
   - `app/components/about/HighlightIcon.tsx`.
   - `app/components/about/ContactForm.tsx` (cliente), con el comportamiento del template: sacudida si falta un campo, terminal de éxito y `ENVIAR OTRO MENSAJE`.

   Verificación: comparar `/about` con el HTML standalone abierto en el navegador.
4. **Nav.** En `Nav.tsx`, añadir `Acerca de` después de `Salón de la Fama`, en escritorio y panel móvil, activo en `/about`. Verificación: el estado activo es correcto en cada ruta.
5. **Revelado y movimiento reducido.** Generalizar `RevealOnScroll.tsx` (hoy solo busca secciones de `.home`) y usarlo en `/about` para el divisor y la sección de contacto. Ampliar el bloque `prefers-reduced-motion` con las animaciones de `/about` (píxeles del divisor, cursor, sacudida, transiciones de los destacados y entrada de la página). Verificación: la landing sigue revelando sus secciones; probar `/about` con y sin la preferencia.
6. **Server Action.** Instalar `resend`. Crear `app/about/contact.ts`, `app/about/actions.ts` y `.env.example`, y añadir `!.env.example` a `.gitignore` (hoy `.env*` lo ignoraría). La acción:
   - Devuelve `{ ok: true }` sin enviar si `website` tiene contenido.
   - Recorta los campos y devuelve `{ ok: false }` si falta alguno, el correo no tiene formato válido o se supera un límite.
   - Devuelve `{ ok: false }` y registra la causa en el servidor si faltan las variables o si Resend responde con `error`.

   Verificación: `npm run build` pasa sin variables definidas.
7. **Conectar el formulario.** `ContactForm.tsx` llama a la acción:
   - Mientras responde, el botón muestra `ENVIANDO…` y está deshabilitado.
   - `ok: true` muestra la terminal de éxito del template, con sus textos literales.
   - `ok: false` o una excepción de red muestran la misma terminal en rojo, con la línea `> [ERROR] NO SE PUDO ENVIAR EL MENSAJE. INTÉNTALO DE NUEVO.` y el botón `REINTENTAR`, que vuelve al formulario con lo escrito intacto.
   - Honeypot `website`: fuera de pantalla, `tabIndex={-1}`, `aria-hidden` y `autoComplete="off"`.
   - `maxLength` en los campos según `CONTACT_LIMITS`.

   Verificación: con la API key en `.env.local`, llega un correo real.
8. **Verificación final.** `npm run lint` y `npm run build`, y revisar `/about` en escritorio y a 375 px. Las capturas van en `.playwright-screenshots/`.

---

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] La consola del navegador no muestra errores ni avisos de hidratación en `/about`.
- [ ] `/about` muestra el hero, 3 destacados, el divisor de 24 píxeles y la sección de contacto con 3 indicadores, con los textos del template.
- [ ] El nav muestra `Inicio`, `Biblioteca`, `Salón de la Fama`, `Acerca de`; en `/about` solo `Acerca de` está activo.
- [ ] Enviar con algún campo vacío o solo con espacios sacude el formulario y no envía nada.
- [ ] Mientras se envía, el botón muestra `ENVIANDO…` y no admite un segundo envío.
- [ ] Un envío válido muestra la terminal verde con el nombre en mayúsculas, y llega un correo a `CONTACT_TO_EMAIL` con nombre, correo y mensaje.
- [ ] Al responder ese correo, el destinatario es el correo del visitante.
- [ ] `ENVIAR OTRO MENSAJE` vuelve al formulario vacío.
- [ ] Con una API key inválida o sin variables de entorno, aparece la terminal roja y `REINTENTAR` conserva lo escrito.
- [ ] Con el honeypot relleno se muestra el éxito y no se envía ningún correo.
- [ ] `RESEND_API_KEY` no aparece en el código del cliente ni en ningún archivo versionado.
- [ ] La landing sigue revelando sus secciones al hacer scroll.
- [ ] Con `prefers-reduced-motion: reduce`, `/about` no tiene animaciones y todo el contenido es visible sin hacer scroll previo.
- [ ] A 375 px no hay scroll horizontal y los destacados y el contacto se apilan.

---

## Decisions

- **Sí:** ruta `/about`, en inglés como `/games` y `/auth`.
- **Sí:** Server Action para el envío. Descartado: Route Handler, porque no hay otros consumidores.
- **Sí:** remitente `onboarding@resend.dev`; no requiere dominio.
- **No:** acuse al visitante; exige dominio verificado y permitiría usar el formulario para enviar correos a terceros.
- **Sí:** terminal roja para el error, coherente con la de éxito. Descartado: una línea bajo el botón.
- **Sí:** botón `ENVIANDO…`. Descartado: terminal con líneas progresivas.
- **Sí:** honeypot y límites. **No:** límite por IP; en memoria no es fiable en serverless.
- **Sí:** textos literales del template, incluido "RESPUESTA EN 24-48H".

---

## Risks

| Riesgo | Mitigación |
| --- | --- |
| Con `onboarding@resend.dev`, Resend rechaza destinatarios distintos del correo de la cuenta | Documentarlo en `.env.example`; el rechazo se ve como terminal roja y queda registrado en el servidor. |
| El honeypot no frena envíos manuales ni bots específicos, que pueden agotar la cuota de Resend | Se asume para el MVP; el límite de envíos va en otra spec. |
| El SDK de Resend devuelve `error` sin lanzar excepción y se mostraría un éxito falso | La acción comprueba `error` y además captura excepciones. |
| El autocompletado rellena el honeypot y un mensaje real se descarta en silencio | `autoComplete="off"` y campo fuera del orden de tabulación. |
