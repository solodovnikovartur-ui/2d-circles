export type Difficulty = "normal" | "hard" | "guard";

export type PlayMode =
  | "normal"
  | "speed"
  | "double"
  | "triple"
  | "speed-double"
  | "guard-double"
  | "guard-patrol";

export interface GameSettings {
  difficulty: Difficulty;
  mode: PlayMode;
}

export const LEVEL_TARGETS = [2, 5, 10] as const;
export const LEVEL_HAZARDS = [1, 3, 5] as const;

export const MAX_LEVEL = LEVEL_TARGETS.length;

export interface MenuOption {
  mode: PlayMode;
  label: string;
  className?: string;
}

export function isGuardGameplay(settings: GameSettings): boolean {
  return settings.difficulty === "guard";
}

export function isGuardMode(settings: GameSettings): boolean {
  return settings.difficulty === "guard" && settings.mode === "normal";
}

export function isPatrolChallenge(settings: GameSettings): boolean {
  return settings.difficulty === "guard" && settings.mode === "guard-patrol";
}

export function getCircleMultiplier(settings: GameSettings): number {
  const { difficulty, mode } = settings;

  if (mode === "triple") return 3;
  if (mode === "double" || mode === "speed-double") return 2;
  if (mode === "normal" && difficulty === "hard") return 2;
  return 1;
}

export function getTimeLimit(settings: GameSettings): number | null {
  if (isGuardGameplay(settings)) return null;

  const { difficulty, mode } = settings;
  if (mode === "speed-double") return 60;
  if (mode === "speed") return difficulty === "hard" ? 30 : 60;
  return null;
}

export function getLevelTarget(level: number, settings: GameSettings): number {
  if (isGuardGameplay(settings)) {
    return getLevelHazards(level, settings);
  }

  const base = LEVEL_TARGETS[level - 1] ?? LEVEL_TARGETS[LEVEL_TARGETS.length - 1];
  return base * getCircleMultiplier(settings);
}

export function getLevelHazards(level: number, settings: GameSettings): number {
  const base = LEVEL_HAZARDS[level - 1] ?? LEVEL_HAZARDS[LEVEL_HAZARDS.length - 1];
  return base * getCircleMultiplier(settings);
}

export function getGuardEnemyHp(settings: GameSettings): number {
  if (isPatrolChallenge(settings)) return 5;
  if (settings.mode === "guard-double") return 6;
  return 3;
}

export function formatTime(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const minutes = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  return `${minutes}:${secs.toString().padStart(2, "0")}`;
}

export function getDifficultyLabel(difficulty: Difficulty): string {
  switch (difficulty) {
    case "hard":
      return "Сложно";
    case "guard":
      return "Страж";
    default:
      return "Обычно";
  }
}

export function getSettingsLabel(settings: GameSettings): string {
  const { difficulty, mode } = settings;

  if (mode === "guard-patrol") return "Охрана";
  if (mode === "guard-double") return "×2 HP";
  if (isGuardMode(settings)) return "Страж";

  if (mode === "normal") {
    return difficulty === "hard" ? "Сложно (×2)" : "Обычный";
  }

  switch (mode) {
    case "speed":
      return difficulty === "hard" ? "За 30 сек" : "За минуту";
    case "double":
      return "×2 кругов";
    case "triple":
      return "×3 кругов";
    case "speed-double":
      return "Минута + ×2";
    default:
      return "Обычный";
  }
}

export function getMenuOptions(difficulty: Difficulty): MenuOption[] {
  if (difficulty === "guard") {
    return [
      { mode: "normal", label: "Играть заново" },
      { mode: "guard-double", label: "Челлендж: ×2 HP", className: "hud__btn--guard-hp" },
      { mode: "guard-patrol", label: "Челлендж: охрана", className: "hud__btn--patrol" },
    ];
  }

  if (difficulty === "hard") {
    return [
      { mode: "normal", label: "Играть заново" },
      { mode: "speed", label: "Челлендж: за 30 сек", className: "hud__btn--speed" },
      { mode: "triple", label: "Челлендж: ×3 кругов", className: "hud__btn--triple" },
      {
        mode: "speed-double",
        label: "Челлендж: минута + ×2",
        className: "hud__btn--mixed",
      },
    ];
  }

  return [
    { mode: "normal", label: "Играть заново" },
    { mode: "speed", label: "Челлендж: за минуту", className: "hud__btn--speed" },
    { mode: "double", label: "Челлендж: ×2 кругов", className: "hud__btn--double" },
  ];
}

export function getResultTitle(
  settings: GameSettings,
  result: { finished: boolean; challengeFailed: boolean; gameOver: boolean },
): string {
  if (result.gameOver) return "Проиграл!";
  if (result.challengeFailed) return "Время вышло!";
  if (settings.mode !== "normal") return "Челлендж пройден!";
  if (isGuardMode(settings)) return "Победа!";
  return "Победа!";
}

export function getResultText(
  settings: GameSettings,
  result: { challengeFailed: boolean; gameOver: boolean },
  elapsed: number,
): string {
  if (result.gameOver) {
    if (isPatrolChallenge(settings)) {
      return "Стрела охранника попала в цель — прячься от обзора!";
    }
    if (isGuardGameplay(settings)) {
      return "Коснулся врага — атакуй на расстоянии!";
    }
    return "Коснулся красного круга — избегай их!";
  }

  if (result.challengeFailed) {
    const limit = getTimeLimit(settings);
    return limit
      ? `Не успел пройти все уровни за ${formatTime(limit)}`
      : "Челлендж не пройден";
  }

  const { mode } = settings;

  if (mode === "guard-patrol") {
    return "Все охранники уничтожены";
  }
  if (mode === "guard-double") {
    return "Все враги с удвоенным HP уничтожены";
  }
  if (isGuardMode(settings)) {
    return "Все враги уничтожены — режим Страж пройден";
  }

  if (mode === "speed") {
    return `Все уровни за ${formatTime(elapsed)}`;
  }
  if (mode === "double") {
    return "Собрал в два раза больше кругов на каждом уровне";
  }
  if (mode === "triple") {
    return "Собрал в три раза больше кругов на каждом уровне";
  }
  if (mode === "speed-double") {
    return `Все уровни за ${formatTime(elapsed)} с удвоенным числом кругов`;
  }
  if (settings.difficulty === "hard") {
    return "Сложный режим пройден — в два раза больше кругов";
  }
  return "Все уровни пройдены";
}

export const DEFAULT_SETTINGS: GameSettings = {
  difficulty: "normal",
  mode: "normal",
};

/** Совместимость со старым state после hot reload */
export function resolveSettings(
  state: Partial<{ settings?: GameSettings; mode?: PlayMode; difficulty?: Difficulty }>,
): GameSettings {
  if (state.settings) {
    return { ...state.settings };
  }

  return {
    difficulty: state.difficulty ?? DEFAULT_SETTINGS.difficulty,
    mode: state.mode ?? DEFAULT_SETTINGS.mode,
  };
}

/** @deprecated используй getSettingsLabel */
export const getModeLabel = getSettingsLabel;
