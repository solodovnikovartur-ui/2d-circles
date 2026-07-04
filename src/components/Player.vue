<script setup lang="ts">
import type { Vec2 } from "../game/types";
import { PLAYER_RADIUS } from "../game/Game";

defineProps<{
  position: Vec2;
  invincible?: boolean;
}>();

const size = PLAYER_RADIUS * 2;
</script>

<template>
  <div
    class="player"
    :class="{ 'player--invincible': invincible }"
    :style="{
      width: `${size}px`,
      height: `${size}px`,
      transform: `translate(${position.x - PLAYER_RADIUS}px, ${position.y - PLAYER_RADIUS}px)`,
    }"
  />
</template>
