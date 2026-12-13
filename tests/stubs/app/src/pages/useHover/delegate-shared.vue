<template>
  <SharedParent />
</template>

<script setup lang="ts">
import SharedParent from './SharedParent.vue'
import { delegateHover } from '../../../../../../src/extracted/delegateHover'

delegateHover()

window.testState = {}
</script>
