import type { Vec2 } from "./types";

export interface WaveProjectile {
  id: number;
  position: Vec2;
  velocity: Vec2;
  radius: number;
  lifetime: number;
}

export const WAVE_SPEED = 300;
export const WAVE_RADIUS = 5;
export const WAVE_LIFETIME = 0.4;
export const ATTACK_COOLDOWN = 0.5;
export const ATTACK_DAMAGE = 1;
export const WAVE_DIRECTIONS = 8;

export function createAttackWave(origin: Vec2, startId: number): WaveProjectile[] {
  const waves: WaveProjectile[] = [];

  for (let i = 0; i < WAVE_DIRECTIONS; i++) {
    const angle = (Math.PI * 2 * i) / WAVE_DIRECTIONS;
    waves.push({
      id: startId + i,
      position: { x: origin.x, y: origin.y },
      velocity: {
        x: Math.cos(angle) * WAVE_SPEED,
        y: Math.sin(angle) * WAVE_SPEED,
      },
      radius: WAVE_RADIUS,
      lifetime: WAVE_LIFETIME,
    });
  }

  return waves;
}

export function updateWave(
  wave: WaveProjectile,
  bounds: { width: number; height: number },
  dt: number,
): boolean {
  wave.position.x += wave.velocity.x * dt;
  wave.position.y += wave.velocity.y * dt;
  wave.lifetime -= dt;

  if (wave.lifetime <= 0) return false;

  const margin = wave.radius;
  return (
    wave.position.x >= margin &&
    wave.position.x <= bounds.width - margin &&
    wave.position.y >= margin &&
    wave.position.y <= bounds.height - margin
  );
}
