import type { Vec2 } from "./types";
import { circlesOverlap, HAZARD_RADIUS, spawnCircles, type CircleEntity } from "./collectibles";

export const PATROL_GUARD_RADIUS = 16;
export const PATROL_GUARD_HP = 5;
export const VISION_RADIUS = 110;
export const VISION_ANGLE = Math.PI / 3;
export const SHOOT_COOLDOWN = 1.1;
export const SCAN_SPEED = 1.1;
export const TURN_SPEED = 10;
export const ARROW_SPEED = 240;
export const ARROW_RADIUS = 4;

const PATROL_SPEED = { min: 18, max: 32 };

export interface PatrolGuard extends CircleEntity {
  kind: "patrol";
  hp: number;
  maxHp: number;
  visionRadius: number;
  facingAngle: number;
  shootCooldown: number;
  seesPlayer: boolean;
}

export interface Arrow {
  id: number;
  position: Vec2;
  velocity: Vec2;
  radius: number;
}

export function spawnPatrolGuards(
  count: number,
  bounds: { width: number; height: number },
  avoid: { position: Vec2; radius: number }[],
): PatrolGuard[] {
  return spawnCircles(
    count,
    PATROL_GUARD_RADIUS,
    bounds,
    avoid,
    PATROL_SPEED,
  ).map((item) => ({
    ...item,
    kind: "patrol" as const,
    hp: PATROL_GUARD_HP,
    maxHp: PATROL_GUARD_HP,
    visionRadius: VISION_RADIUS,
    facingAngle: Math.random() * Math.PI * 2,
    shootCooldown: 0,
    seesPlayer: false,
  }));
}

export function angleToPoint(from: Vec2, to: Vec2): number {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

export function lerpAngle(current: number, target: number, t: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * Math.min(1, t);
}

export function canSeePlayer(
  guardPos: Vec2,
  visionRadius: number,
  facingAngle: number,
  player: Vec2,
  visionAngle = VISION_ANGLE,
): boolean {
  const dx = player.x - guardPos.x;
  const dy = player.y - guardPos.y;
  const distSq = dx * dx + dy * dy;

  if (distSq > visionRadius * visionRadius) return false;

  const angleToPlayer = Math.atan2(dy, dx);
  let diff = angleToPlayer - facingAngle;

  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;

  return Math.abs(diff) <= visionAngle / 2;
}

export function isPlayerInRange(guardPos: Vec2, visionRadius: number, player: Vec2): boolean {
  const dx = player.x - guardPos.x;
  const dy = player.y - guardPos.y;
  return dx * dx + dy * dy <= visionRadius * visionRadius;
}

export function createArrow(from: Vec2, target: Vec2, id: number): Arrow {
  const dx = target.x - from.x;
  const dy = target.y - from.y;
  const len = Math.hypot(dx, dy) || 1;

  return {
    id,
    position: { x: from.x, y: from.y },
    velocity: {
      x: (dx / len) * ARROW_SPEED,
      y: (dy / len) * ARROW_SPEED,
    },
    radius: ARROW_RADIUS,
  };
}

export function updateArrow(
  arrow: Arrow,
  bounds: { width: number; height: number },
  dt: number,
): boolean {
  arrow.position.x += arrow.velocity.x * dt;
  arrow.position.y += arrow.velocity.y * dt;

  const margin = arrow.radius;
  return (
    arrow.position.x >= margin &&
    arrow.position.x <= bounds.width - margin &&
    arrow.position.y >= margin &&
    arrow.position.y <= bounds.height - margin
  );
}

export function getEnemyRadius(kind: "red" | "patrol"): number {
  return kind === "patrol" ? PATROL_GUARD_RADIUS : HAZARD_RADIUS;
}

export { circlesOverlap };
