import {
  ATTACK_COOLDOWN,
  ATTACK_DAMAGE,
  createAttackWave,
  updateWave,
  WAVE_DIRECTIONS,
  type WaveProjectile,
} from "./attacks";
import {
  circlesOverlap,
  COLLECTIBLE_RADIUS,
  HAZARD_RADIUS,
  moveCircle,
  spawnCollectibles,
  spawnHazards,
  type Collectible,
  type Hazard,
} from "./collectibles";
import {
  canSeePlayer,
  createArrow,
  getEnemyRadius,
  isPlayerInRange,
  lerpAngle,
  angleToPoint,
  PATROL_GUARD_RADIUS,
  SCAN_SPEED,
  SHOOT_COOLDOWN,
  spawnPatrolGuards,
  TURN_SPEED,
  updateArrow,
  type Arrow,
} from "./guards";
import { Input } from "./Input";
import {
  DEFAULT_SETTINGS,
  getGuardEnemyHp,
  getLevelHazards,
  getLevelTarget,
  getTimeLimit,
  isGuardGameplay,
  isPatrolChallenge,
  MAX_LEVEL,
  type GameSettings,
} from "./levels";
import type { Vec2 } from "./types";

export const GAME_WIDTH = 640;
export const GAME_HEIGHT = 360;
export const PLAYER_RADIUS = 16;
const PLAYER_SPEED = 200;
export const SPAWN_INVINCIBILITY = 2;

export interface GameState {
  player: Vec2;
  collectibles: Collectible[];
  hazards: Hazard[];
  waves: WaveProjectile[];
  arrows: Arrow[];
  level: number;
  collected: number;
  target: number;
  settings: GameSettings;
  elapsed: number;
  timeRemaining: number | null;
  attackCooldown: number;
  invincibilityRemaining: number;
  finished: boolean;
  challengeFailed: boolean;
  gameOver: boolean;
}

export class Game {
  private input = new Input();
  private player: Vec2 = { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 };
  private collectibles: Collectible[] = [];
  private hazards: Hazard[] = [];
  private waves: WaveProjectile[] = [];
  private arrows: Arrow[] = [];
  private level = 1;
  private collected = 0;
  private settings: GameSettings = { ...DEFAULT_SETTINGS };
  private elapsed = 0;
  private attackCooldown = 0;
  private invincibilityRemaining = SPAWN_INVINCIBILITY;
  private finished = false;
  private challengeFailed = false;
  private gameOver = false;
  private lastTime = 0;
  private running = false;
  private nextEntityId = 0;

  constructor(private onStateChange?: (state: GameState) => void) {
    this.startLevel(1);
  }

  start(): void {
    this.running = true;
    requestAnimationFrame((time) => this.loop(time));
  }

  stop(): void {
    this.running = false;
  }

  restart(settings: GameSettings = DEFAULT_SETTINGS): void {
    this.settings = { ...settings };
    this.level = 1;
    this.collected = 0;
    this.elapsed = 0;
    this.attackCooldown = 0;
    this.waves = [];
    this.arrows = [];
    this.finished = false;
    this.challengeFailed = false;
    this.gameOver = false;
    this.lastTime = 0;
    this.startLevel(1);
  }

  private loop(time: number): void {
    if (!this.running) return;

    const dt = this.lastTime === 0 ? 0 : (time - this.lastTime) / 1000;
    this.lastTime = time;

    this.update(dt);

    requestAnimationFrame((t) => this.loop(t));
  }

  private update(dt: number): void {
    if (this.finished || this.challengeFailed || this.gameOver) return;

    this.elapsed += dt;
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.invincibilityRemaining = Math.max(0, this.invincibilityRemaining - dt);

    const timeLimit = getTimeLimit(this.settings);
    if (timeLimit !== null && this.elapsed >= timeLimit) {
      this.challengeFailed = true;
      this.emitState();
      return;
    }

    let dx = 0;
    let dy = 0;

    if (this.input.isDown("ArrowLeft") || this.input.isDown("KeyA")) dx -= 1;
    if (this.input.isDown("ArrowRight") || this.input.isDown("KeyD")) dx += 1;
    if (this.input.isDown("ArrowUp") || this.input.isDown("KeyW")) dy -= 1;
    if (this.input.isDown("ArrowDown") || this.input.isDown("KeyS")) dy += 1;

    if (dx !== 0 && dy !== 0) {
      const len = Math.SQRT2;
      dx /= len;
      dy /= len;
    }

    this.player.x += dx * PLAYER_SPEED * dt;
    this.player.y += dy * PLAYER_SPEED * dt;

    const margin = PLAYER_RADIUS;
    this.player.x = Math.max(margin, Math.min(GAME_WIDTH - margin, this.player.x));
    this.player.y = Math.max(margin, Math.min(GAME_HEIGHT - margin, this.player.y));

    if (isGuardGameplay(this.settings)) {
      this.tryAttack();
    }

    this.updateMovingCircles(dt);

    if (isPatrolChallenge(this.settings)) {
      this.updatePatrolGuards(dt);
      this.updateArrows(dt);
    }

    this.updateWaves(dt);

    if (!this.isInvincible() && this.checkArrowHit()) {
      this.gameOver = true;
      this.emitState();
      return;
    }

    if (!this.isInvincible() && this.checkHazardCollision()) {
      this.gameOver = true;
      this.emitState();
      return;
    }

    if (isGuardGameplay(this.settings)) {
      this.checkWaveHits();
      this.checkGuardWin();
    } else {
      this.collectPickups();
    }

    this.emitState();
  }

  private isInvincible(): boolean {
    return this.invincibilityRemaining > 0;
  }

  private tryAttack(): void {
    if (this.attackCooldown > 0) return;

    const pressed =
      this.input.isPressed("Space") ||
      this.input.isPressed("KeyJ") ||
      this.input.isPressed("KeyF");

    if (!pressed) return;

    const spawned = createAttackWave(this.player, this.nextEntityId);
    this.nextEntityId += WAVE_DIRECTIONS;
    this.waves.push(...spawned);
    this.attackCooldown = ATTACK_COOLDOWN;
  }

  private updatePatrolGuards(dt: number): void {
    for (const hazard of this.hazards) {
      if (hazard.kind !== "patrol") continue;

      const visionRadius = hazard.visionRadius ?? 0;
      const facing = hazard.facingAngle ?? 0;
      const wasSeeing = hazard.seesPlayer ?? false;
      const inRange = isPlayerInRange(hazard.position, visionRadius, this.player);
      const seesNow = canSeePlayer(hazard.position, visionRadius, facing, this.player);

      if (seesNow || (wasSeeing && inRange)) {
        const targetAngle = angleToPoint(hazard.position, this.player);
        hazard.facingAngle = lerpAngle(facing, targetAngle, TURN_SPEED * dt);
      } else {
        hazard.facingAngle = facing + SCAN_SPEED * dt;
      }

      hazard.seesPlayer = canSeePlayer(
        hazard.position,
        visionRadius,
        hazard.facingAngle ?? 0,
        this.player,
      );

      if (!hazard.seesPlayer) {
        if (!inRange) {
          hazard.shootCooldown = 0;
        }
        continue;
      }

      hazard.shootCooldown = (hazard.shootCooldown ?? 0) - dt;
      const justSpotted = !wasSeeing;

      if (justSpotted || (hazard.shootCooldown ?? 0) <= 0) {
        this.arrows.push(createArrow(hazard.position, this.player, this.nextEntityId++));
        hazard.shootCooldown = SHOOT_COOLDOWN;
      }
    }
  }

  private updateArrows(dt: number): void {
    const bounds = { width: GAME_WIDTH, height: GAME_HEIGHT };
    this.arrows = this.arrows.filter((arrow) => updateArrow(arrow, bounds, dt));
  }

  private checkArrowHit(): boolean {
    return this.arrows.some((arrow) =>
      circlesOverlap(this.player, arrow.position, PLAYER_RADIUS, arrow.radius),
    );
  }

  private updateWaves(dt: number): void {
    const bounds = { width: GAME_WIDTH, height: GAME_HEIGHT };
    this.waves = this.waves.filter((wave) => updateWave(wave, bounds, dt));
  }

  private checkWaveHits(): void {
    const remainingWaves: WaveProjectile[] = [];

    for (const wave of this.waves) {
      let hit = false;

      for (const hazard of this.hazards) {
        const radius = getEnemyRadius(hazard.kind);
        if (circlesOverlap(wave.position, hazard.position, wave.radius, radius)) {
          hazard.hp -= ATTACK_DAMAGE;
          hit = true;
          break;
        }
      }

      if (!hit) {
        remainingWaves.push(wave);
      }
    }

    this.waves = remainingWaves;
    this.hazards = this.hazards.filter((hazard) => hazard.hp > 0);
    this.collected = getLevelTarget(this.level, this.settings) - this.hazards.length;
  }

  private checkGuardWin(): void {
    if (this.hazards.length > 0) return;

    if (this.level >= MAX_LEVEL) {
      this.finished = true;
    } else {
      this.startLevel(this.level + 1);
    }
  }

  private updateMovingCircles(dt: number): void {
    const bounds = { width: GAME_WIDTH, height: GAME_HEIGHT };

    for (const collectible of this.collectibles) {
      moveCircle(collectible, COLLECTIBLE_RADIUS, bounds, dt);
    }

    for (const hazard of this.hazards) {
      const radius = getEnemyRadius(hazard.kind);
      moveCircle(hazard, radius, bounds, dt);
    }
  }

  private checkHazardCollision(): boolean {
    return this.hazards.some((hazard) => {
      const radius = getEnemyRadius(hazard.kind);
      return circlesOverlap(this.player, hazard.position, PLAYER_RADIUS, radius);
    });
  }

  private collectPickups(): void {
    const remaining: Collectible[] = [];

    for (const collectible of this.collectibles) {
      if (
        circlesOverlap(
          this.player,
          collectible.position,
          PLAYER_RADIUS,
          COLLECTIBLE_RADIUS,
        )
      ) {
        this.collected += 1;
      } else {
        remaining.push(collectible);
      }
    }

    this.collectibles = remaining;

    if (this.collected >= getLevelTarget(this.level, this.settings)) {
      if (this.level >= MAX_LEVEL) {
        this.finished = true;
      } else {
        this.startLevel(this.level + 1);
      }
    }
  }

  private startLevel(level: number): void {
    this.level = level;
    this.collected = 0;
    this.waves = [];
    this.arrows = [];
    this.player = { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 };
    this.nextEntityId = 0;
    this.invincibilityRemaining = SPAWN_INVINCIBILITY;

    const bounds = { width: GAME_WIDTH, height: GAME_HEIGHT };
    const guard = isGuardGameplay(this.settings);
    const patrol = isPatrolChallenge(this.settings);
    const enemyRadius = patrol ? PATROL_GUARD_RADIUS : HAZARD_RADIUS;
    const playerAvoid = {
      position: this.player,
      radius: PLAYER_RADIUS + enemyRadius + 8,
    };

    this.collectibles = [];

    if (!guard) {
      const spawnedCollectibles = spawnCollectibles(
        getLevelTarget(level, this.settings),
        bounds,
        [playerAvoid],
      );

      this.collectibles = spawnedCollectibles.map((item) => ({
        ...item,
        id: this.nextEntityId++,
      }));
    }

    const avoidForEnemies = guard
      ? [playerAvoid]
      : [
          playerAvoid,
          ...this.collectibles.map((item) => ({
            position: item.position,
            radius: COLLECTIBLE_RADIUS + HAZARD_RADIUS + 4,
          })),
        ];

    const enemyCount = getLevelHazards(level, this.settings);

    if (patrol) {
      const spawned = spawnPatrolGuards(enemyCount, bounds, avoidForEnemies);
      this.hazards = spawned.map((item) => ({
        ...item,
        id: this.nextEntityId++,
      }));
    } else {
      const enemyHp = guard ? getGuardEnemyHp(this.settings) : 1;
      const spawned = spawnHazards(enemyCount, bounds, avoidForEnemies, enemyHp);
      this.hazards = spawned.map((item) => ({
        ...item,
        id: this.nextEntityId++,
      }));
    }

    this.emitState();
  }

  private emitState(): void {
    const timeLimit = getTimeLimit(this.settings);

    this.onStateChange?.({
      player: { ...this.player },
      collectibles: this.collectibles.map((item) => ({
        ...item,
        position: { ...item.position },
        velocity: { ...item.velocity },
      })),
      hazards: this.hazards.map((item) => ({
        ...item,
        position: { ...item.position },
        velocity: { ...item.velocity },
        kind: item.kind,
        hp: item.hp,
        maxHp: item.maxHp,
        visionRadius: item.visionRadius,
        facingAngle: item.facingAngle,
        seesPlayer: item.seesPlayer,
      })),
      waves: this.waves.map((item) => ({
        ...item,
        position: { ...item.position },
        velocity: { ...item.velocity },
      })),
      arrows: this.arrows.map((item) => ({
        ...item,
        position: { ...item.position },
        velocity: { ...item.velocity },
      })),
      level: this.level,
      collected: this.collected,
      target: getLevelTarget(this.level, this.settings),
      settings: { ...this.settings },
      elapsed: this.elapsed,
      timeRemaining:
        timeLimit !== null ? Math.max(0, timeLimit - this.elapsed) : null,
      attackCooldown: this.attackCooldown,
      invincibilityRemaining: this.invincibilityRemaining,
      finished: this.finished,
      challengeFailed: this.challengeFailed,
      gameOver: this.gameOver,
    });
  }
}

export function createInitialGameState(): GameState {
  return {
    player: { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 },
    collectibles: [],
    hazards: [],
    waves: [],
    arrows: [],
    level: 1,
    collected: 0,
    target: getLevelTarget(1, DEFAULT_SETTINGS),
    settings: { ...DEFAULT_SETTINGS },
    elapsed: 0,
    timeRemaining: null,
    attackCooldown: 0,
    invincibilityRemaining: SPAWN_INVINCIBILITY,
    finished: false,
    challengeFailed: false,
    gameOver: false,
  };
}
