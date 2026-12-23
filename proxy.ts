import { NextResponse, type NextRequest } from "next/server";
import { GAMES } from "@/app/data/games";

// Con cacheComponents, un notFound() dentro de la página llega después de haber
// enviado el 200. Los ids inexistentes se cortan aquí para responder 404.
export function proxy(request: NextRequest) {
  const id = request.nextUrl.pathname.split("/")[2];
  if (GAMES.some((g) => g.id === id)) return NextResponse.next();

  return NextResponse.rewrite(new URL("/_not-found", request.url), {
    status: 404,
  });
}

export const config = {
  matcher: ["/games/:id", "/games/:id/jugar"],
};
