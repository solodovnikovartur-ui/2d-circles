<script setup lang="ts">
import type { Arrow } from "../game/guards";
import { ARROW_RADIUS } from "../game/guards";

defineProps<{
  arrow: Arrow;
}>();

const length = ARROW_RADIUS * 5;
const thickness = ARROW_RADIUS * 2;
</script>

<template>
  <div
    class="arrow"
    :style="{
      width: `${length}px`,
      height: `${thickness}px`,
      transform: `translate(${arrow.position.x}px, ${arrow.position.y}px) rotate(${Math.atan2(arrow.velocity.y, arrow.velocity.x)}rad)`,
    }"
  />
</template>
