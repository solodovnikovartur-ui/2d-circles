import type { Vec2 } from "./types";

export interface CircleEntity {
  id: number;
  position: Vec2;
  velocity: Vec2;
}

export const COLLECTIBLE_RADIUS = 12;
export const HAZARD_RADIUS = 14;

const COLLECTIBLE_SPEED = { min: 28, max: 48 };
const HAZARD_SPEED = { min: 38, max: 58 };

export function circlesOverlap(a: Vec2, b: Vec2, radiusA: number, radiusB: number): boolean {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const minDistance = radiusA + radiusB;
  return dx * dx + dy * dy < minDistance * minDistance;
}

function randomVelocity(speed: { min: number; max: number }): Vec2 {
  const angle = Math.random() * Math.PI * 2;
  const magnitude = speed.min + Math.random() * (speed.max - speed.min);
  return {
    x: Math.cos(angle) * magnitude,
    y: Math.sin(angle) * magnitude,
  };
}

interface AvoidPoint {
  position: Vec2;
  radius: number;
}

export function spawnCircles(
  count: number,
  radius: number,
  bounds: { width: number; height: number },
  avoid: AvoidPoint[],
  speed: { min: number; max: number },
): CircleEntity[] {
  const margin = radius + 8;
  const circles: CircleEntity[] = [];
  let nextId = 0;

  for (let i = 0; i < count; i++) {
    let placed = false;

    for (let attempt = 0; attempt < 80; attempt++) {
      const position: Vec2 = {
        x: margin + Math.random() * (bounds.width - margin * 2),
        y: margin + Math.random() * (bounds.height - margin * 2),
      };

      const overlaps = avoid.some((item) =>
        circlesOverlap(position, item.position, radius, item.radius),
      );
      const overlapsCircle = circles.some((item) =>
        circlesOverlap(position, item.position, radius, radius),
      );

      if (!overlaps && !overlapsCircle) {
        circles.push({ id: nextId++, position, velocity: randomVelocity(speed) });
        placed = true;
        break;
      }
    }

    if (!placed) {
      circles.push({
        id: nextId++,
        position: {
          x: margin + ((i + 1) * (bounds.width - margin * 2)) / (count + 1),
          y: margin + (i % 2 === 0 ? bounds.height * 0.35 : bounds.height * 0.65),
        },
        velocity: randomVelocity(speed),
      });
    }
  }

  return circles;
}

export function moveCircle(
  circle: CircleEntity,
  radius: number,
  bounds: { width: number; height: number },
  dt: number,
): void {
  circle.position.x += circle.velocity.x * dt;
  circle.position.y += circle.velocity.y * dt;

  const margin = radius;

  if (circle.position.x < margin) {
    circle.position.x = margin;
    circle.velocity.x *= -1;
  } else if (circle.position.x > bounds.width - margin) {
    circle.position.x = bounds.width - margin;
    circle.velocity.x *= -1;
  }

  if (circle.position.y < margin) {
    circle.position.y = margin;
    circle.velocity.y *= -1;
  } else if (circle.position.y > bounds.height - margin) {
    circle.position.y = bounds.height - margin;
    circle.velocity.y *= -1;
  }
}

export type Collectible = CircleEntity;

export function spawnCollectibles(
  count: number,
  bounds: { width: number; height: number },
  avoid: AvoidPoint[],
): Collectible[] {
  return spawnCircles(count, COLLECTIBLE_RADIUS, bounds, avoid, COLLECTIBLE_SPEED);
}

export interface Hazard extends CircleEntity {
  kind: "red" | "patrol";
  hp: number;
  maxHp: number;
  visionRadius?: number;
  facingAngle?: number;
  shootCooldown?: number;
  seesPlayer?: boolean;
}

export const HAZARD_HP = 3;

export function spawnHazards(
  count: number,
  bounds: { width: number; height: number },
  avoid: AvoidPoint[],
  hp = 1,
): Hazard[] {
  return spawnCircles(count, HAZARD_RADIUS, bounds, avoid, HAZARD_SPEED).map((item) => ({
    ...item,
    kind: "red" as const,
    hp,
    maxHp: hp,
  }));
}
