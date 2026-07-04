<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { GameState } from "../game/Game";
import {
  formatTime,
  getDifficultyLabel,
  getGuardEnemyHp,
  getMenuOptions,
  getResultText,
  getResultTitle,
  getSettingsLabel,
  isGuardGameplay,
  isPatrolChallenge,
  resolveSettings,
  type Difficulty,
  type GameSettings,
  type PlayMode,
} from "../game/levels";

const props = defineProps<{
  state: GameState;
}>();

const emit = defineEmits<{
  restart: [settings: GameSettings];
}>();

const selectedDifficulty = ref<Difficulty>("normal");

const settings = computed(() => resolveSettings(props.state));
const guardGameplay = computed(() => isGuardGameplay(settings.value));
const patrolMode = computed(() => isPatrolChallenge(settings.value));

const showEndScreen = computed(
  () => props.state.finished || props.state.challengeFailed || props.state.gameOver,
);

watch(
  () => showEndScreen.value,
  (showMenu) => {
    if (showMenu) {
      selectedDifficulty.value = settings.value.difficulty;
    }
  },
);

function restart(mode: PlayMode): void {
  emit("restart", {
    difficulty: selectedDifficulty.value,
    mode,
  });
}

function showModePanel(): boolean {
  const current = settings.value;
  return current.mode !== "normal" || current.difficulty !== "normal";
}

function progressLabel(): string {
  return guardGameplay.value ? "Уничтожено" : "Собрано";
}

function guardHint(): string {
  if (patrolMode.value) {
    return "WASD — движение · Пробел — атака · охранники (5 HP) стреляют если видят";
  }
  const hp = getGuardEnemyHp(settings.value);
  return `WASD — движение · Пробел — волна-атака · уничтожь врагов (${hp} HP)`;
}
</script>

<template>
  <div class="hud">
    <div class="hud__top">
      <div class="hud__panel">
        <span class="hud__label">Уровень</span>
        <span class="hud__value">{{ state.level }} / 3</span>
      </div>
      <div class="hud__panel">
        <span class="hud__label">{{ progressLabel() }}</span>
        <span class="hud__value">{{ state.collected }} / {{ state.target }}</span>
      </div>
      <div v-if="showModePanel()" class="hud__panel hud__panel--mode">
        <span class="hud__label">Режим</span>
        <span class="hud__value">{{ getSettingsLabel(settings) }}</span>
      </div>
      <div v-if="state.timeRemaining !== null" class="hud__panel hud__panel--timer">
        <span class="hud__label">Осталось</span>
        <span
          class="hud__value"
          :class="{ 'hud__value--urgent': state.timeRemaining <= 10 }"
        >
          {{ formatTime(state.timeRemaining) }}
        </span>
      </div>
      <div v-if="state.invincibilityRemaining > 0 && !showEndScreen" class="hud__panel hud__panel--shield">
        <span class="hud__label">Щит</span>
        <span class="hud__value">{{ state.invincibilityRemaining.toFixed(1) }}с</span>
      </div>
      <div v-if="guardGameplay && !showEndScreen" class="hud__panel hud__panel--attack">
        <span class="hud__label">Атака</span>
        <span class="hud__value">
          {{ state.attackCooldown > 0 ? "..." : "Готова" }}
        </span>
      </div>
    </div>

    <p v-if="!showEndScreen" class="hud__hint">
      <template v-if="guardGameplay">{{ guardHint() }}</template>
      <template v-else>
        WASD / стрелки — движение · жёлтые — собрать, красные — избегать
      </template>
    </p>

    <div v-if="showEndScreen" class="hud__overlay">
      <div class="hud__message" :class="{ 'hud__message--fail': state.gameOver }">
        <h2>
          {{
            getResultTitle(settings, {
              finished: state.finished,
              challengeFailed: state.challengeFailed,
              gameOver: state.gameOver,
            })
          }}
        </h2>
        <p>
          {{
            getResultText(
              settings,
              {
                challengeFailed: state.challengeFailed,
                gameOver: state.gameOver,
              },
              state.elapsed,
            )
          }}
        </p>

        <div class="hud__difficulty">
          <span class="hud__difficulty-label">Сложность</span>
          <div class="hud__difficulty-toggle hud__difficulty-toggle--three">
            <button
              type="button"
              :class="{ 'is-active': selectedDifficulty === 'normal' }"
              @click="selectedDifficulty = 'normal'"
            >
              {{ getDifficultyLabel("normal") }}
            </button>
            <button
              type="button"
              :class="{ 'is-active is-active--hard': selectedDifficulty === 'hard' }"
              @click="selectedDifficulty = 'hard'"
            >
              {{ getDifficultyLabel("hard") }}
            </button>
            <button
              type="button"
              :class="{ 'is-active is-active--guard': selectedDifficulty === 'guard' }"
              @click="selectedDifficulty = 'guard'"
            >
              {{ getDifficultyLabel("guard") }}
            </button>
          </div>
        </div>

        <div class="hud__actions">
          <button
            v-for="option in getMenuOptions(selectedDifficulty)"
            :key="option.mode"
            type="button"
            :class="option.className"
            @click="restart(option.mode)"
          >
            {{ option.label }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
