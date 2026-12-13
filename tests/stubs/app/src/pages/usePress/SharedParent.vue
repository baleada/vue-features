<template>
  <SharedElement :parentRef="parentRef" />
</template>

<script setup lang="ts">
import { shallowRef, ref, watch } from 'vue'
import SharedElement from './SharedElement.vue'
import { usePress } from '../../../../../../src/extensions/usePress'

// Mirrors a parent composable (e.g. `useModal`'s button) whose ref
// is passed down and combined with the child's own ref on one element.
const element = shallowRef<HTMLElement>()
const parentRef = (el: HTMLElement) => element.value = el
const press = usePress(element)
const count = ref(0)

watch(press.firstDescriptor, () => count.value++)

window.testState.parent = { press, count }
</script>
