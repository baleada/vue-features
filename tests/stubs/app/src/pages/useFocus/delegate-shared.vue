<template>
  <SharedParent />
</template>

<script setup lang="ts">
import SharedParent from './SharedParent.vue'
import { delegateFocus } from '../../../../../../src/extracted/delegateFocus'

delegateFocus()

window.testState = {}
</script>
