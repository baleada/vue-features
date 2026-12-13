import {
  provide,
  type InjectionKey,
  type Ref,
  type onMounted,
  type onScopeDispose,
  type watch,
} from 'vue'
import { on } from '../affordances'
import { useBody } from './useBody'
import { type SupportedElement } from './toRenderedKind'
import {
  type Delegated,
} from './createToDelegatedsByElementEntries'
import {
  createDelegatedsByElement,
} from './createDelegatedsByElement'

export type FocusCreateOn = (scoped: {
  watch: typeof watch,
  onMounted: typeof onMounted,
  onScopeDispose: typeof onScopeDispose,
}) => typeof on<Ref<SupportedElement>, 'focusin' | 'focusout'>

type FocusEffects = {
  focusin: (event: FocusEvent) => void,
  focusout: (event: FocusEvent) => void,
}

export const focusInjectionKey: InjectionKey<{ createOn: FocusCreateOn }> = Symbol('Focus')

export type DelegateFocusOptions = {
  element?: Ref<SupportedElement>,
}

export function delegateFocus (options: DelegateFocusOptions = {}) {
  const { element } = options,
        elements = new Set<SupportedElement>(),
        { delegatedsByElement, onDelegate } = createDelegatedsByElement<FocusEffects, undefined>({
          afterFirstMap: element => elements.add(element),
          afterLastUnmap: element => elements.delete(element),
        }),
        createOn: FocusCreateOn = scoped => {
          const delegated: Delegated<FocusEffects, undefined> = {
            effects: {} as FocusEffects,
            options: undefined,
          }

          return (element, effects) => {
            onDelegate({ delegated, element, effects, scoped })

            return listenablesByType
          }
        },
        narrowedElement = element || useBody().element

  const listenablesByType = on(
    narrowedElement,
    {
      focusin: event => {
        for (const element of elements) {
          if (!element.contains(event.target as Node)) continue
          for (const delegated of delegatedsByElement.get(element) ?? []) {
            delegated.effects.focusin?.(event)
          }
        }
      },
      focusout: event => {
        for (const element of elements) {
          if (!element.contains(event.target as Node)) continue
          for (const delegated of delegatedsByElement.get(element) ?? []) {
            delegated.effects.focusout?.(event)
          }
        }
      },
    }
  ) as unknown as ReturnType<ReturnType<FocusCreateOn>>

  provide(focusInjectionKey, { createOn })
}
