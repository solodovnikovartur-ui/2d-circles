<script setup lang="ts">
import type { WaveProjectile } from "../game/attacks";
import { WAVE_RADIUS } from "../game/attacks";

defineProps<{
  wave: WaveProjectile;
}>();

const size = WAVE_RADIUS * 2;
</script>

<template>
  <div
    class="wave"
    :style="{
      width: `${size}px`,
      height: `${size}px`,
      transform: `translate(${wave.position.x - WAVE_RADIUS}px, ${wave.position.y - WAVE_RADIUS}px)`,
    }"
  />
</template>
