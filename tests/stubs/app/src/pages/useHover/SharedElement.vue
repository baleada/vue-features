<template>
  <button :ref="createMultiRef(childRef, parentRef)">
    Shared
  </button>
</template>

<script setup lang="ts">
import { shallowRef } from 'vue'
import { useHover } from '../../../../../../src/extensions/useHover'
import { createMultiRef } from '../../../../../../src/transforms/createMultiRef'

const props = defineProps<{ parentRef: (el: HTMLElement) => void }>()
const parentRef = props.parentRef

const element = shallowRef<HTMLElement>()
const childRef = (el: HTMLElement) => element.value = el
const hover = useHover(element)

window.testState.child = { element, hover }
</script>
