<script setup lang="ts">
import type { Collectible } from "../game/collectibles";
import { COLLECTIBLE_RADIUS } from "../game/collectibles";

defineProps<{
  collectible: Collectible;
}>();

const size = COLLECTIBLE_RADIUS * 2;
</script>

<template>
  <div
    class="collectible"
    :style="{
      width: `${size}px`,
      height: `${size}px`,
      transform: `translate(${collectible.position.x - COLLECTIBLE_RADIUS}px, ${collectible.position.y - COLLECTIBLE_RADIUS}px)`,
    }"
  />
</template>
