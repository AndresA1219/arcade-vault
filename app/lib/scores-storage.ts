// Puntajes guardados mock (solo navegador). Se reemplaza por un backend más adelante.
export type StoredScore = {
  game: string;
  score: number;
  name: string;
  at: number; // Date.now()
};

const KEY = "av_scores";

function readAll(): StoredScore[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as StoredScore[]) : [];
  } catch {
    return [];
  }
}

export function saveScore(entry: StoredScore): void {
  try {
    const all = readAll();
    all.push(entry);
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // localStorage bloqueado: se ignora, la app sigue funcionando.
  }
}

// Mejor puntaje del usuario `name` en el juego `gameId`, o null si no hay marcas.
export function getBestScore(gameId: string, name: string): number | null {
  const mine = readAll().filter((s) => s.game === gameId && s.name === name);
  if (mine.length === 0) return null;
  return Math.max(...mine.map((s) => s.score));
}
