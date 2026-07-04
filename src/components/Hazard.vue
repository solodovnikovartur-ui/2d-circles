<script setup lang="ts">
import { computed } from "vue";
import type { Hazard } from "../game/collectibles";
import { HAZARD_RADIUS } from "../game/collectibles";
import { PATROL_GUARD_RADIUS, VISION_ANGLE } from "../game/guards";

const props = defineProps<{
  hazard: Hazard;
}>();

const radius = computed(() =>
  props.hazard.kind === "patrol" ? PATROL_GUARD_RADIUS : HAZARD_RADIUS,
);
const size = computed(() => radius.value * 2);
const visionSize = computed(() => (props.hazard.visionRadius ?? 0) * 2);
const visionAngleDeg = computed(() => (VISION_ANGLE * 180) / Math.PI);
const facingDeg = computed(() =>
  props.hazard.facingAngle !== undefined
    ? (props.hazard.facingAngle * 180) / Math.PI
    : 0,
);
</script>

<template>
  <div
    class="enemy"
    :class="{
      'enemy--patrol': hazard.kind === 'patrol',
      'enemy--alert': hazard.seesPlayer,
      'enemy--damaged': hazard.maxHp > 1 && hazard.hp < hazard.maxHp,
    }"
    :style="{
      width: `${size}px`,
      height: `${size}px`,
      transform: `translate(${hazard.position.x - radius}px, ${hazard.position.y - radius}px)`,
    }"
  >
    <div
      v-if="hazard.kind === 'patrol' && hazard.visionRadius"
      class="enemy__vision-cone"
      :style="{
        width: `${visionSize}px`,
        height: `${visionSize}px`,
        left: `${radius - hazard.visionRadius}px`,
        top: `${radius - hazard.visionRadius}px`,
        transform: `rotate(${facingDeg}deg)`,
        '--vision-angle': `${visionAngleDeg}deg`,
      }"
    />
    <div
      v-if="hazard.kind === 'patrol'"
      class="enemy__facing"
      :style="{ transform: `rotate(${facingDeg}deg)` }"
    />
    <span v-if="hazard.maxHp > 1" class="enemy__hp">{{ hazard.hp }}</span>
  </div>
</template>
