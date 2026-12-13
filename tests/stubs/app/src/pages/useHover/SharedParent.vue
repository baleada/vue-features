<template>
  <SharedElement :parentRef="parentRef" />
</template>

<script setup lang="ts">
import { shallowRef } from 'vue'
import SharedElement from './SharedElement.vue'
import { useHover } from '../../../../../../src/extensions/useHover'

// Mirrors a parent composable whose ref is passed down and
// combined with the child's own ref on one element.
const element = shallowRef<HTMLElement>()
const parentRef = (el: HTMLElement) => element.value = el
const hover = useHover(element)

window.testState.parent = { hover }
</script>
