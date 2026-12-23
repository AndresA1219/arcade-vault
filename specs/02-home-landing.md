# SPEC 02 — Home como landing page

> **Status:** aprobado
> **Depends on:** SPEC 01
> **Date:** 2026-12-23
> **Objective:** Convertir `/` en la landing page del template `references/templates/home-about/` y mover la Biblioteca y sus rutas de juego bajo `/games`.

---

## Por qué existe esta spec

El template nuevo abre en una pantalla Home que la SPEC 01 no incluía; hoy `/` es la Biblioteca.

**Los nombres de archivo de `references/templates/home-about/` están cruzados** y no sirven como guía:

| Archivo | Contenido real |
| --- | --- |
| `nav (1).jsx` | HTML standalone con todo el paquete (incluye `home.jsx` y el CSS) |
| `home (1).jsx` | `nav.jsx` |
| `download (1) (1)` | `about.jsx` |
| `about (1).jsx` | CSS del tema |
| `arcade-vault-standalone (1).html` | Imagen WebP |
| `styles (1).css` | `.DS_Store` de macOS |

La fuente de verdad del Home está **dentro de `nav (1).jsx`**:

- Componente: entrada de `<script type="__bundler/manifest">` (JSON; cada `data` va en base64 y, si `compressed`, en gzip) cuyo contenido empieza con `// ===== home.jsx`.
- Estilos: el `<style>` de `<script type="__bundler/template">` (un string JSON), secciones `HOME PAGE`, `ACTIVITY (leaderboard + ticker)` y `PRICING`.

---

## Scope

**In:**

- Nueva landing en `/` con las secciones del template, en este orden: hero (con las 8 siluetas flotantes), "¿Por qué Arcade Vault?", "Juegos disponibles ahora" (6 mini tarjetas), franja de estadísticas, "Actividad en vivo" (últimas puntuaciones y top de hoy), "Precios" (con preguntas frecuentes) y CTA final. El footer global ya existe.
- Traslado de rutas:
  - `/` (Biblioteca) → `/games`
  - `/juegos/[id]` → `/games/[id]`
  - `/juegos/[id]/jugar` → `/games/[id]/jugar`
- Navegación: link `Inicio` (escritorio y panel móvil), `Biblioteca` apuntando a `/games` y estados activos actualizados.
- Enlaces internos existentes actualizados a las rutas nuevas.
- `proxy.ts` para que los juegos inexistentes respondan 404.
- Datos fijos de la landing en `app/data/home.ts`.
- Estilos del Home copiados a `app/globals.css`.
- Aparición de secciones al hacer scroll, respetando `prefers-reduced-motion`.

**Out of scope (para futuras specs):**

- Pantalla "Acerca de", su formulario de contacto y su link en el nav.
- Actividad y ranking reales: las puntuaciones de la landing son fijas y no se cruzan con el Salón de la Fama ni con `av_scores`.
- Adaptar los CTA según la sesión.
- Redirecciones desde las URLs `/juegos/...` antiguas.
- Corregir las cifras o promesas de los textos del template.
- Cambios de diseño respecto al template.
- Juegos reales, backend y autenticación real.

---

## Data model

```ts
// app/data/home.ts
import type { GameColor } from "./games";

export type Feature = {
  icon: "GAMEPAD" | "FREE" | "TROPHY" | "ROCKET";
  title: string;
  desc: string;
  color: GameColor;
};
export type Stat = { value: string; unit: string; sub: string };
export type RecentScore = { player: string; game: string; score: number; ago: string; color: GameColor };
export type TopPlayer = { rank: number; player: string; score: number };
export type Faq = { question: string; answer: string };

export const FEATURES: Feature[];          // 4
export const STATS: Stat[];                // 3
export const RECENT_SCORES: RecentScore[]; // 7
export const TOP_PLAYERS: TopPlayer[];     // 5
export const PRICE_PERKS: string[];        // 6
export const FAQS: Faq[];                  // 3
```

Convenciones:

- Todos los valores y textos se copian literalmente de `home.jsx` (incluidos "12+", "MILES", "GLOBAL").
- "Juegos disponibles ahora" usa `GAMES.slice(0, 6)` de `app/data/games.ts`; no se duplica.
- Los números se formatean con `toLocaleString("es-ES")`.
- No se persiste nada nuevo.

---

## Implementation plan

Cada paso deja la app compilando y navegable. Antes de escribir código de Next.js, leer la guía relevante en `node_modules/next/dist/docs/`. Para la interfaz, usar `/frontend-design` (según `CLAUDE.md`) sin apartarse del template.

1. **Extraer el template.** Desempaquetar `nav (1).jsx` y guardar `references/templates/home-about/home.jsx` y `home.css` (solo las secciones `HOME PAGE`, `ACTIVITY` y `PRICING`). Los archivos originales no se tocan. Verificación: ambos archivos se leen como texto plano.
2. **Mover las rutas.** Crear `app/games/page.tsx` con la Biblioteca y mover `app/juegos/[id]/` a `app/games/[id]/` (incluidos los tipos `PageProps<"/games/[id]">` y `PageProps<"/games/[id]/jugar">`). `app/page.tsx` sigue mostrando la Biblioteca de forma temporal. Actualizar:
   - `GameCard.tsx`: enlace a `/games/[id]`.
   - `GamePlayer.tsx`: `SALIR` a `/games/[id]`; `VOLVER AL VAULT` a `/games`.
   - Detalle: `JUGAR AHORA` a `/games/[id]/jugar`; `VOLVER AL VAULT` a `/games`.
   - `HallOfFame.tsx`: `VOLVER A LA BIBLIOTECA` a `/games`.
   - `AuthForm.tsx`: tras entrar o jugar como invitado, ir a `/games` (como el template).
   - `proxy.ts` (nuevo): responder 404 a los `id` de juego que no estén en `GAMES`.

   Verificación: `npm run build` pasa y el flujo biblioteca → detalle → jugar → volver funciona.
3. **Navegación.** En `Nav.tsx`, añadir `Inicio` (`/`, activo solo en `/`) antes de `Biblioteca`, en escritorio y panel móvil. `Biblioteca` apunta a `/games` y queda activa en todo lo que empiece por `/games`. El logo sigue yendo a `/`. Verificación: el estado activo es correcto en cada ruta.
4. **Datos de la landing.** Crear `app/data/home.ts`. Verificación: `npx tsc --noEmit` pasa.
5. **Estilos.** Añadir a `app/globals.css` las reglas de `home.css`, con sus `@media`, sin redefinir clases que ya existan. Verificación: las pantallas anteriores se ven igual.
6. **Landing.** Reemplazar `app/page.tsx` por el Home (Server Component, `metadata.title` "Inicio"), con componentes en `app/components/home/` (siluetas, iconos de features, mini tarjeta). La navegación usa `Link`:
   - `EXPLORAR JUEGOS`, `VER TODOS LOS JUEGOS` e `INSERTAR MONEDA` → `/games`
   - `CREAR CUENTA` y `EMPEZAR GRATIS` → `/auth`
   - `VER SALÓN` → `/salon`
   - Mini tarjetas → `/games/[id]`

   En este paso las secciones se ven siempre (sin la clase `reveal`). Verificación: comparar con el HTML standalone abierto en el navegador.
7. **Revelado y movimiento reducido.** Crear un componente cliente en `app/components/home/` que aplique `reveal` / `in` con `IntersectionObserver` (umbral 0.12). Añadir un bloque `@media (prefers-reduced-motion: reduce)` que desactive las animaciones de la landing (siluetas, pulso, parpadeo, rebote de la flecha, entrada del ticker y transiciones de revelado) y muestre todo el contenido. Verificación: probar con y sin la preferencia emulada.
8. **Verificación final.** `npm run lint` y `npm run build`, y revisar `/` en escritorio y a 375 px. Las capturas van en `.playwright-screenshots/`.

---

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] La consola del navegador no muestra errores ni avisos de hidratación en `/`, `/games`, `/games/bloque-buster` y `/games/bloque-buster/jugar`.
- [ ] `/` muestra hero, features, juegos, estadísticas, actividad, precios y CTA final, en ese orden.
- [ ] El hero muestra 8 siluetas flotantes.
- [ ] La landing muestra 4 features, 6 mini tarjetas, 3 estadísticas, 7 puntuaciones recientes, 5 jugadores top, 6 ventajas y 3 preguntas frecuentes.
- [ ] `/games` muestra la Biblioteca con 8 tarjetas; buscador y chips funcionan.
- [ ] `/games/no-existe` y `/games/no-existe/jugar` responden 404.
- [ ] `/juegos/caida` responde 404 y no queda ninguna referencia a `/juegos` en `app/`.
- [ ] Cada CTA y mini tarjeta de la landing lleva al destino indicado en el paso 6.
- [ ] El nav muestra `Inicio`, `Biblioteca`, `Salón de la Fama` en ese orden; en `/` solo `Inicio` está activo y en `/games/...` solo `Biblioteca`.
- [ ] El nav no muestra "Acerca de".
- [ ] Tras iniciar sesión o entrar como invitado, se llega a `/games`.
- [ ] `VOLVER AL VAULT` y `VOLVER A LA BIBLIOTECA` llevan a `/games`.
- [ ] Con sesión iniciada, `CREAR CUENTA` y `EMPEZAR GRATIS` siguen visibles y llevan a `/auth`.
- [ ] Cada sección bajo el hero aparece al entrar en pantalla, también al volver a `/` desde otra ruta.
- [ ] Con `prefers-reduced-motion: reduce`, no hay animaciones en la landing y todo el contenido es visible sin hacer scroll previo.
- [ ] A 375 px no hay scroll horizontal y las grillas se apilan como en el template.

---

## Decisions

- **Sí:** el Home es la landing en `/`; la Biblioteca pasa a `/games`.
- **Sí:** detalle y reproductor se mueven a `/games/[id]` y `/games/[id]/jugar`, para no mezclar dos prefijos. El segmento `jugar` no cambia.
- **Sí:** el 404 de juegos inexistentes se resuelve en `proxy.ts`. Con `cacheComponents`, `notFound()` en la página llega cuando el 200 ya se envió.
- **No:** redirecciones desde `/juegos/...`; la app es un MVP sin URLs publicadas.
- **Sí:** tras la autenticación se va a `/games`, como en el template. Cambia el criterio de la SPEC 01 que redirigía a `/`.
- **Sí:** datos fijos en `app/data/home.ts`, reemplazables por consultas. Descartado: derivarlos de `seededScores`, porque cambiaría nombres y cifras del diseño.
- **Sí:** textos literales del template, aunque digan "12+" juegos y haya 8.
- **Sí:** CTA iguales con y sin sesión.
- **Sí:** respetar `prefers-reduced-motion`, algo que el template no hace.
- **No:** incluir "Acerca de"; va en otra spec.

---

## Risks

| Riesgo | Mitigación |
| --- | --- |
| Con `cacheComponents`, Next.js puede conservar la página oculta al navegar y los efectos se vuelven a ejecutar | El observador se crea y desconecta en el efecto, sin depender de un montaje único; hay un criterio para "volver a `/`". |
| Si el JavaScript falla, las secciones con `reveal` quedan invisibles | La clase `reveal` se aplica desde el cliente, de modo que el HTML del servidor es visible. |
| El CSS del paquete redefine clases existentes y altera otras pantallas | Copiar solo las tres secciones indicadas y no duplicar selectores. |
| Los `id` de juego o las rutas quedan a medio migrar | Buscar `/juegos` en `app/` al cerrar el paso 2. |
