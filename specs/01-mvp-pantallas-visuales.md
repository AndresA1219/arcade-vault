# SPEC 01 — MVP visual de Arcade Vault (5 pantallas)

> **Status:** implementado
> **Depends on:** Ninguna
> **Date:** 2026-12-16
> **Objective:** Portar a Next.js las 5 pantallas de `references/templates/` (Biblioteca, Detalle, Reproductor, Auth y Salón de la Fama) con datos ficticios, sin implementar ningún juego.

---

## Por qué existe esta spec

El proyecto sigue siendo el scaffold de Create Next App, pero el tema visual ya está migrado: `app/globals.css` (952 líneas, equivalente a `references/templates/styles.css`) y `app/layout.tsx` (fuentes Press Start 2P, JetBrains Mono y Courier Prime, más las capas `.av-bg` y `.av-noise`). Falta el contenido: las pantallas y la navegación.

Los templates (`references/templates/*.jsx`) son React con UMD, navegación por estado + hash y datos mock globales. Esta spec los traduce al App Router con rutas reales y TypeScript, sin cambiar el diseño.

---

## Scope

**In:**

- Cinco pantallas con rutas reales:
  - `/` — Biblioteca (hero, buscador, chips de categoría, grilla de tarjetas con efecto tilt, estado vacío).
  - `/juegos/[id]` — Detalle (portada, etiquetas, descripción, stats, ranking top 10, acciones).
  - `/juegos/[id]/jugar` — Reproductor (HUD, pantalla CRT con arena decorativa, puntaje simulado, pausa, FIN, modal de fin de juego con guardado).
  - `/auth` — Iniciar sesión / Crear cuenta / Jugar como invitado / botones sociales.
  - `/salon` — Salón de la Fama (tabs por juego, podio, tabla top 12, fila "tu mejor marca").
- Navegación global (`Nav`) con panel móvil, contador de créditos estático y botón de sesión; footer global.
- Datos ficticios en `app/data/` (`games.ts` y `scores.ts`), con tipos TypeScript, pensados para reemplazarse luego por consultas a una base de datos.
- Sesión mock en `localStorage` (`av_user`) y puntajes guardados mock (`av_scores`).
- La fila "tu mejor marca" del Salón lee el mejor puntaje real del usuario desde `av_scores`.
- Respuesta correcta en móvil (el CSS existente ya define el panel móvil y el hamburger).
- Metadatos (`title`) por pantalla.

**Out of scope (para futuras specs):**

- Cualquier juego real: lógica, canvas, controles, colisiones, niveles.
- Backend, base de datos, API routes o Server Actions.
- Autenticación real: validación de contraseña, email, OAuth con Google/GitHub, cookies o JWT.
- Puntajes globales reales: el ranking sigue siendo ficticio y determinista.
- Sistema de créditos funcional: el contador `CRÉDITOS · 03` es decorativo.
- Tests automatizados (el proyecto no tiene test runner).
- Cambios de diseño sobre los templates.
- Internacionalización: la interfaz queda solo en español.

---

## Data model

Los datos viven en `app/data/`. Cada módulo se podrá sustituir de forma independiente por una consulta a base de datos.

```ts
// app/data/games.ts
export type GameColor = "cyan" | "magenta" | "yellow" | "green";
export type GameCategory = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";

export type Game = {
  id: string;          // slug de URL, ej. "bloque-buster"
  title: string;       // "BLOQUE BUSTER"
  short: string;       // descripción corta (tarjeta)
  long: string;        // descripción larga (detalle)
  cat: GameCategory;
  cover: string;       // clase CSS existente en globals.css, ej. "cover-bricks"
  color: GameColor;
  best: number;        // mejor puntaje global (ficticio)
  plays: string;       // "12.4K"
};

export const GAMES: Game[];            // los 8 juegos de references/templates/data.jsx
export const CATS: ("TODOS" | GameCategory)[];
```

```ts
// app/data/scores.ts
export type ScoreRow = { rank: number; name: string; score: number; date: string };

export const PLAYERS: string[];
export function seededScores(seed: number, count?: number): ScoreRow[]; // determinista, count=12 por defecto
```

```ts
// Sesión y puntajes guardados (solo navegador)
// localStorage["av_user"]   → { name: string } | ausente
// localStorage["av_scores"] → StoredScore[]
export type SessionUser = { name: string };           // MAYÚSCULAS, máx. 10 caracteres
export type StoredScore = { game: string; score: number; name: string; at: number }; // at = Date.now()
```

Convenciones:

- Los valores de `GAMES`, `CATS`, `PLAYERS` y el algoritmo de `seededScores` se copian sin cambios de `references/templates/data.jsx`.
- Semillas: Detalle usa `id.length * 17 + 3` (10 filas); Salón usa `id.length * 23 + 7` (12 filas).
- Los números se formatean con `toLocaleString("es-ES")`.
- Las claves de `localStorage` mantienen los nombres del template (`av_user`, `av_scores`).
- El estado de sesión se lee en el cliente tras montar (nunca durante el render del servidor), para evitar errores de hidratación.

---

## Implementation plan

Cada paso deja la app compilando y navegable. Antes de escribir código de Next.js, leer la guía relevante en `node_modules/next/dist/docs/` (en especial rutas dinámicas, Cache Components y componentes cliente).

1. **Datos ficticios.** Crear `app/data/games.ts` y `app/data/scores.ts` con los tipos y valores del data model. Verificación: `npx tsc --noEmit` pasa.
2. **Sesión y puntajes mock.** Crear `app/lib/session.tsx` (`SessionProvider` cliente + hook `useSession()` con `user`, `login(user | null)`, `signOut()`) y `app/lib/scores-storage.ts` (`saveScore(entry)`, `getBestScore(gameId, name)`). Ambos leen y escriben `av_user` / `av_scores` con `try/catch`. Verificación: el proyecto compila.
3. **Layout global.** Crear `app/components/Nav.tsx` (cliente: logo, links Biblioteca y Salón de la Fama con estado activo, contador de créditos, botón de sesión, hamburger y panel móvil) y `app/components/Footer.tsx`. Envolver `children` en `SessionProvider` y montar `Nav` y `Footer` en `app/layout.tsx`, con `<main className="av-main">`. Verificación: el nav se ve en `/` en escritorio y móvil.
4. **Biblioteca (`/`).** Reemplazar el scaffold de `app/page.tsx`. Crear `app/components/GameCard.tsx` (cliente, con tilt) y `app/components/Library.tsx` (cliente: buscador, chips, grilla, estado vacío "NO HAY RESULTADOS"). Cada tarjeta navega a `/juegos/[id]`. Verificación: filtrar por texto y por categoría funciona.
5. **Detalle (`/juegos/[id]`).** Crear `app/juegos/[id]/page.tsx` con la portada, etiquetas, stats, ranking (`seededScores`) y botones `JUGAR AHORA` (a `/jugar`) y `VOLVER AL VAULT`. Si el `id` no existe, responder con `notFound()`. Verificación: abrir `/juegos/caida` y `/juegos/no-existe`.
6. **Auth (`/auth`).** Crear `app/auth/page.tsx` y un formulario cliente con tabs `INICIAR SESIÓN` / `CREAR CUENTA` (el campo email solo aparece en "crear cuenta"). Al enviar, `login({ name })` con `(usuario || "PLAYER1").toUpperCase().slice(0, 10)` y redirección a `/`. `JUGAR COMO INVITADO` llama a `login(null)` y redirige a `/`. Los botones Google y GitHub no hacen nada. Verificación: tras entrar, el nav muestra el nombre y sobrevive a un reload.
7. **Reproductor (`/juegos/[id]/jugar`).** Crear `app/juegos/[id]/jugar/page.tsx` y un componente cliente `GamePlayer` con HUD (jugador, puntaje, vidas, nivel), CRT con arena decorativa, puntaje simulado (+10 a +99 cada 220 ms), pausa con overlay, botón `FIN`, botón `SALIR` (a `/juegos/[id]`) y modal de fin con input de iniciales (máx. 10, mayúsculas), `GUARDAR PUNTUACIÓN` (llama a `saveScore`), `JUGAR DE NUEVO` y `VOLVER AL VAULT`. El nombre inicial es `user.name` o `INVITADO`. Verificación: jugar, pulsar FIN, guardar y confirmar la entrada en `localStorage["av_scores"]`.
8. **Salón (`/salon`).** Crear `app/salon/page.tsx` y un componente cliente `HallOfFame` con tabs por juego, podio (2.º, 1.º, 3.º), tabla de 12 filas y fila "TU MEJOR MARCA EN {JUEGO}" visible solo con sesión. Esa fila usa `getBestScore(gameId, user.name)`: el rango es 1 + la cantidad de filas ficticias con mayor puntaje, y sin marcas guardadas muestra `AÚN SIN MARCA`. Incluye el botón `VOLVER A LA BIBLIOTECA`. Verificación: guardar un puntaje en el paso 7 y verlo aquí.
9. **Metadatos y limpieza.** Definir `metadata` por ruta (`title`: "Biblioteca", "{JUEGO}", "Iniciar sesión", "Salón de la Fama") y eliminar los restos del scaffold que ya no se usen (`public/next.svg`, `public/vercel.svg` si ninguna pantalla los referencia). Verificación: `npm run lint` y `npm run build` terminan sin errores.

---

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] La consola del navegador no muestra errores ni avisos de hidratación en ninguna de las 5 rutas.
- [ ] `/` muestra 8 tarjetas; escribir "caí" deja solo CAÍDA; el chip `SHOOTER` deja exactamente 2 (INVASORES y ROCAS).
- [ ] Una búsqueda sin coincidencias muestra "NO HAY RESULTADOS".
- [ ] Hacer clic en una tarjeta o en `JUGAR` navega a `/juegos/[id]` de ese juego.
- [ ] `/juegos/bloque-buster` muestra título, descripción larga, `12.4K` partidas y 10 filas de ranking con las 3 primeras destacadas.
- [ ] `/juegos/no-existe` y `/juegos/no-existe/jugar` responden con la página 404.
- [ ] `JUGAR AHORA` lleva a `/juegos/[id]/jugar`, donde el puntaje empieza en 0 y sube solo.
- [ ] `PAUSA` detiene el puntaje y muestra "EN PAUSA"; `REANUDAR` lo retoma.
- [ ] `FIN` abre el modal con la puntuación final; `GUARDAR PUNTUACIÓN` agrega una entrada `{ game, score, name, at }` a `localStorage["av_scores"]` y muestra "PUNTUACIÓN GUARDADA_".
- [ ] `JUGAR DE NUEVO` reinicia puntaje, vidas y nivel; `SALIR` vuelve al detalle de ese juego.
- [ ] En `/auth`, `CREAR CUENTA` muestra el campo de correo e `INICIAR SESIÓN` lo oculta.
- [ ] Enviar el formulario con usuario `px_kai` guarda `{"name":"PX_KAI"}` en `av_user`, redirige a `/` y el nav muestra `PX_KAI ▾`.
- [ ] Con el usuario vacío, el nombre guardado es `PLAYER1`.
- [ ] Recargar la página conserva la sesión; hacer clic en el botón de usuario del nav la cierra y vuelve a mostrar `Iniciar Sesión`.
- [ ] `JUGAR COMO INVITADO` redirige a `/` sin sesión y el reproductor propone `INVITADO` como nombre.
- [ ] `/salon` muestra podio y 12 filas; cambiar de tab cambia los datos y es determinista entre recargas.
- [ ] Con sesión y sin puntajes guardados, la fila "TU MEJOR MARCA" muestra `AÚN SIN MARCA`; tras guardar un puntaje con ese mismo nombre en un juego, muestra ese puntaje en ese juego.
- [ ] Sin sesión, la fila "TU MEJOR MARCA" no aparece.
- [ ] A un ancho de 375 px el nav muestra el hamburger y el panel móvil abre y cierra con su backdrop.
- [ ] Los links `Biblioteca` y `Salón de la Fama` marcan el estado activo; `Biblioteca` queda activo también en detalle y reproductor.
- [ ] No queda ninguna referencia a `next.svg` ni al texto del scaffold ("To get started, edit the page.tsx").

---

## Decisions

- **Sí:** rutas reales del App Router (`/`, `/juegos/[id]`, `/juegos/[id]/jugar`, `/auth`, `/salon`). Dan URLs compartibles y back/forward nativos. Descartado: una sola página con estado y hash, como el template; va contra el modelo del App Router.
- **Sí:** mantener la simulación del Reproductor (puntaje que sube solo, pausa, modal de fin). Valida todo el flujo visual sin implementar un juego. Descartado: pantalla estática con "PRÓXIMAMENTE"; deja sin probar el guardado de puntaje.
- **Sí:** sesión y puntajes mock en `localStorage` (`av_user`, `av_scores`), con los nombres del template. Descartado: no persistir nada, porque el ciclo jugar → guardar → ver no se podría comprobar; y tampoco incluir sesión, porque dejaría sin sentido el nav y la fila "tu marca".
- **Sí:** la fila "TU MEJOR MARCA" usa el mejor puntaje real de `av_scores`. Un puntaje cuenta como del usuario si su `name` coincide con `user.name`. Descartado: el valor inventado del template, que escribe datos que nadie lee.
- **Sí:** datos en `app/data/` con un módulo por entidad (`games.ts`, `scores.ts`). Cada uno se reemplaza por una consulta a base de datos de forma independiente. Descartado: un único `index.ts`, que mezclaría juegos y puntajes. Descartado: JSON estáticos, porque se pierde la variación por juego de `seededScores`.
- **Sí:** reutilizar las clases CSS ya presentes en `app/globals.css` (`.av-nav`, `.card`, `.podium`, `.cover-*`, etc.). Descartado: reescribir con utilidades de Tailwind, porque cambiaría el diseño y duplicaría estilos.
- **Sí:** `app/components/` y `app/lib/` como ubicaciones de componentes compartidos y de utilidades de sesión y puntajes. Los nombres exactos de archivo se ajustan en la revisión si se prefiere otra estructura.
- **Sí:** la página de detalle y la del reproductor son Server Components que resuelven el `Game` por `id` y pasan datos al componente cliente. Solo las partes con estado o `localStorage` son `"use client"`.
- **No:** versionar las claves de `localStorage` (`av_user:v1`). Son mocks que se eliminan cuando exista backend.
- **No:** validar formularios. Cualquier usuario entra y la contraseña y el email se ignoran, igual que en el template.

---

## Risks

| Riesgo | Mitigación |
| --- | --- |
| Next.js 16 con `cacheComponents` tiene cambios incompatibles frente al conocimiento común (por ejemplo, `params` asíncrono y APIs dinámicas) | Leer `node_modules/next/dist/docs/` antes de cada paso que toque rutas dinámicas o el layout. |
| Leer `localStorage` durante el render provoca errores de hidratación | Leer la sesión solo dentro de `useEffect` tras montar; el primer render siempre es el de "sin sesión". |
| Parpadeo del botón `Iniciar Sesión` antes de cargar la sesión | Aceptado en este MVP; si molesta, se reserva el ancho del botón en una spec de pulido. |
| `localStorage` bloqueado (modo privado o cookies deshabilitadas) | Todo acceso va dentro de `try/catch`; sin almacenamiento, la sesión vive solo en memoria y la app sigue funcionando. |
| `Math.random` en el puntaje simulado rompe la hidratación | Solo se usa dentro de efectos y manejadores, nunca en el render inicial. |
| La clase `.av-main` o los estilos del layout difieren del template | Comparar con `references/templates/Arcade Vault.html` al montar el layout (paso 3). |

---

## What is **not** in this spec

- Ningún juego real (lógica, renderizado, controles ni niveles).
- Backend, base de datos o API.
- Autenticación real u OAuth con Google y GitHub.
- Ranking global real ni validación de puntajes.
- Créditos funcionales.
- Tests automatizados.
- Cambios de diseño respecto a los templates.

Cada uno de estos puntos, si se aborda, va en su propia spec.
