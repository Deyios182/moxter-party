// Integrate angular speed, capped at 4.3 rad/s. No browser uptime in physics.
export function bladeRotation(seconds: number): number {
  const ramp = Math.min(seconds, 2.8 / 0.065);
  return 1.5 * seconds + 0.0325 * ramp * ramp + 2.8 * (seconds - ramp);
}

export function elapsedSeconds(now: number, start: number): number {
  return Math.max(0, now - start) / 1000;
}

export function botPhase(id: string): number {
  let seed = 0;
  for (let i = 0; i < id.length; i++) seed = (seed * 31 + id.charCodeAt(i)) >>> 0;
  return (seed % 997) * Math.PI * 2 / 997;
}

export function shuffled<T>(items: T[], random = Math.random): T[] {
  const list = items.slice();
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Inverse of object-fit: contain, including the bars in landscape mode.
export function aimPoint(x: number, y: number, width: number, height: number,
                         arenaWidth: number, arenaHeight: number) {
  const scale = Math.min(width / arenaWidth, height / arenaHeight);
  if (scale <= 0) return null;
  const wx = (x - width / 2) / scale + arenaWidth / 2;
  const wy = (y - height / 2) / scale + arenaHeight / 2;
  if (wx < 0 || wy < 0 || wx > arenaWidth || wy > arenaHeight) return null;
  return { x: wx, y: wy };
}

// Return a draw on equal scores instead of favoring the first key in Firebase.
export function uniqueLeader(scores: [string, number][]): string | null {
  let best = -Infinity;
  let winner: string | null = null;
  for (const [uid, score] of scores) {
    if (score > best) {
      best = score;
      winner = uid;
    } else if (score === best) winner = null;
  }
  return winner;
}
