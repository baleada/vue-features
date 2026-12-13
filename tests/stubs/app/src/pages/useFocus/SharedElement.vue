<template>
  <button :ref="createMultiRef(childRef, parentRef)">
    Shared
  </button>
</template>

<script setup lang="ts">
import { shallowRef } from 'vue'
import { useFocus } from '../../../../../../src/extensions/useFocus'
import { createMultiRef } from '../../../../../../src/transforms/createMultiRef'

const props = defineProps<{ parentRef: (el: HTMLElement) => void }>()
const parentRef = props.parentRef

const element = shallowRef<HTMLElement>()
const childRef = (el: HTMLElement) => element.value = el
const focus = useFocus(element)

window.testState.child = { element, focus }
</script>
