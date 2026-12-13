<template>
  <button :ref="createMultiRef(childRef, parentRef)">
    Shared
  </button>
</template>

<script setup lang="ts">
import { shallowRef, ref, watch } from 'vue'
import { usePress } from '../../../../../../src/extensions/usePress'
import { createMultiRef } from '../../../../../../src/transforms/createMultiRef'

const props = defineProps<{ parentRef: (el: HTMLElement) => void }>()
const parentRef = props.parentRef

const element = shallowRef<HTMLElement>()
const childRef = (el: HTMLElement) => element.value = el
const press = usePress(element)
const count = ref(0)

watch(press.firstDescriptor, () => count.value++)

window.testState.child = { element, press, count }
</script>
