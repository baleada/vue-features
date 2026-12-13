import type { Ref, onMounted, onScopeDispose, watch } from 'vue'
import { type SupportedElement } from './toRenderedKind'
import {
  type Delegated,
} from './createToDelegatedsByElementEntries'

export type CreateDelegatedsByElementOptions = {
  /**
   * Called when an element gets its first delegated
   */
  afterFirstMap?: (element: SupportedElement) => void,
  /**
   * Called when an element loses its last delegated
   */
  afterLastUnmap?: (element: SupportedElement) => void,
}

export type OnDelegateScoped = {
  watch: typeof watch,
  onMounted: typeof onMounted,
  onScopeDispose: typeof onScopeDispose,
}

// Multiple composables can target the same element (e.g. two refs combined
// with `createMultiRef`), so each element maps to a set of delegateds
// instead of a single one.
export function createDelegatedsByElement<Effects, Options> (
  options: CreateDelegatedsByElementOptions = {}
) {
  const { afterFirstMap, afterLastUnmap } = options,
        delegatedsByElement = new WeakMap<SupportedElement, Set<Delegated<Effects, Options>>>(),
        map = (element: SupportedElement, delegated: Delegated<Effects, Options>) => {
          const delegateds = delegatedsByElement.get(element)

          if (delegateds) {
            delegateds.add(delegated)
            return
          }

          delegatedsByElement.set(element, new Set([delegated]))
          afterFirstMap?.(element)
        },
        unmap = (element: SupportedElement, delegated: Delegated<Effects, Options>) => {
          const delegateds = delegatedsByElement.get(element)

          if (!delegateds) return

          delegateds.delete(delegated)

          if (delegateds.size) return

          delegatedsByElement.delete(element)
          afterLastUnmap?.(element)
        },
        onDelegate = (
          { delegated, element, effects, scoped }: {
            delegated: Delegated<Effects, Options>,
            element: Ref<SupportedElement>,
            effects: object,
            scoped: OnDelegateScoped,
          }
        ) => {
          Object.assign(delegated.effects, effects)

          let mapped: SupportedElement | undefined

          scoped.onMounted(() => {
            scoped.watch(
              element,
              current => {
                if (current === mapped) return

                if (mapped) unmap(mapped, delegated)
                mapped = current || undefined
                if (mapped) map(mapped, delegated)
              },
              { immediate: true }
            )
          })

          scoped.onScopeDispose(() => {
            if (mapped) unmap(mapped, delegated)
            mapped = undefined
          })
        }

  return { delegatedsByElement, onDelegate }
}
