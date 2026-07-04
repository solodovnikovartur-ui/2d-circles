<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import ArrowView from "./components/Arrow.vue";
import CollectibleView from "./components/Collectible.vue";
import GameHud from "./components/GameHud.vue";
import HazardView from "./components/Hazard.vue";
import Player from "./components/Player.vue";
import WaveView from "./components/Wave.vue";
import {
  createInitialGameState,
  Game,
  GAME_HEIGHT,
  GAME_WIDTH,
  type GameState,
} from "./game/Game";
import type { GameSettings } from "./game/levels";

const gameState = ref<GameState>(createInitialGameState());

let game: Game | null = null;

onMounted(() => {
  game = new Game((state) => {
    gameState.value = state;
  });
  game.start();
});

onUnmounted(() => {
  game?.stop();
});

function restartGame(settings: GameSettings): void {
  game?.restart(settings);
}
</script>

<template>
  <div class="game-shell">
    <div
      class="game-world"
      :style="{ width: `${GAME_WIDTH}px`, height: `${GAME_HEIGHT}px` }"
    >
      <CollectibleView
        v-for="item in gameState.collectibles"
        :key="`c-${item.id}`"
        :collectible="item"
      />
      <HazardView
        v-for="item in gameState.hazards"
        :key="`h-${item.id}`"
        :hazard="item"
      />
      <WaveView
        v-for="item in gameState.waves"
        :key="`w-${item.id}`"
        :wave="item"
      />
      <ArrowView
        v-for="item in gameState.arrows"
        :key="`a-${item.id}`"
        :arrow="item"
      />
      <Player
        :position="gameState.player"
        :invincible="gameState.invincibilityRemaining > 0"
      />
      <GameHud :state="gameState" @restart="restartGame" />
    </div>
  </div>
</template>
