<template>
  <SharedParent />
</template>

<script setup lang="ts">
import SharedParent from './SharedParent.vue'
import { delegatePress } from '../../../../../../src/extracted/delegatePress'

delegatePress()

window.testState = {}
</script>
