import {
  provide,
  type InjectionKey,
  type Ref,
  type onMounted,
  type onScopeDispose,
  type watch,
} from 'vue'
import { pipe as chain } from 'lazy-collections'
import {
  createPointerhover,
  type PointerhoverType,
  type PointerhoverMetadata,
  createFilter,
  type RecognizeableOptions,
} from '@baleada/logic'
import {
  defineRecognizeableEffect,
  on,
  type OnEffectConfig,
} from '../affordances'
import { type UseHoverOptions } from '../extensions/useHover'
import { useBody } from './useBody'
import { type SupportedElement } from './toRenderedKind'
import {
  createToDelegatedsByElementEntries,
  type Delegated,
  type DelegatedsByElementEntry,
} from './createToDelegatedsByElementEntries'
import {
  createDelegatedsByElement,
} from './createDelegatedsByElement'

export type HoverCreateOn = (scoped: {
  watch: typeof watch,
  onMounted: typeof onMounted,
  onScopeDispose: typeof onScopeDispose,
  options: UseHoverOptions,
}) => typeof on<
  Ref<SupportedElement>,
  'recognizeable',
  PointerhoverMetadata
>

type HoverEffects = {
  recognizeable: OnEffectConfig<Ref<SupportedElement>, PointerhoverType, PointerhoverMetadata>,
}

export const hoverInjectionKey: InjectionKey<{ createOn: HoverCreateOn }> = Symbol('Hover')

export const supportedOptions: (keyof Pick<UseHoverOptions, 'onOver' | 'onOut'>)[] = ['onOver', 'onOut']

export type DelegateHoverOptions = {
  element?: Ref<SupportedElement>,
  listenable?: {
    recognizeable?: Omit<RecognizeableOptions<PointerhoverType, PointerhoverMetadata>, 'effects'>,
  },
}

// TODO:
// - scoped onRender instead of onMounted?
export function delegateHover (options: DelegateHoverOptions = {}) {
  const { element } = options,
        { delegatedsByElement, onDelegate } = createDelegatedsByElement<HoverEffects, UseHoverOptions>(),
        createOn: HoverCreateOn = scoped => {
          const delegated: Delegated<HoverEffects, UseHoverOptions> = {
            effects: {} as HoverEffects,
            options: scoped.options,
          }

          return (element, effects) => {
            onDelegate({ delegated, element, effects, scoped })

            return listenablesByType
          }
        },
        narrowedElement = element || useBody().element,
        toDelegatedsByElementEntries = createToDelegatedsByElementEntries(delegatedsByElement)

  // LISTENABLES BY TYPE
  const listenablesByType = on(
    narrowedElement,
    {
      ...defineRecognizeableEffect(narrowedElement, 'pointerhover', {
        createEffect: ({ listenable, ...api }) => event => chain(
          () => listenable.recognizeable.metadata.points.end,
          toDelegatedsByElementEntries,
          (delegatedsByElementEntries: DelegatedsByElementEntry<HoverEffects, UseHoverOptions>[]) => {
            const { x, y } = listenable.recognizeable.metadata.points.end,
                  [topmostElement] = document.elementsFromPoint(x, y)

            return createFilter<DelegatedsByElementEntry<HoverEffects, UseHoverOptions>>(
              ({ element }) => (
                element.contains(delegatedsByElementEntries[0].element)
                && element.contains(topmostElement)
              )
            )(delegatedsByElementEntries)
          },
          (delegatedsByElementEntries: DelegatedsByElementEntry<HoverEffects, UseHoverOptions>[]) => {
            for (const { delegateds } of delegatedsByElementEntries) {
              for (const delegated of delegateds ?? []) {
                delegated
                  .effects
                  ['recognizeable_pointerhover' as keyof HoverEffects]
                  ?.createEffect({ listenable, ...api })(event)
              }
            }
          }
        )(),
        options: {
          listenable: {
            ...options.listenable,
            recognizeable: {
              ...options.listenable?.recognizeable,
              effects: createPointerhover({
                onOver: api => chain(
                  () => api.metadata.points.end,
                  toDelegatedsByElementEntries,
                  (delegatedsByElementEntries: DelegatedsByElementEntry<HoverEffects, UseHoverOptions>[]) => {
                    for (const { delegateds } of delegatedsByElementEntries) {
                      for (const delegated of delegateds ?? []) {
                        delegated
                          .options
                          .onOver?.(api)
                      }
                    }
                  },
                )(),
                onOut: api => chain(
                  () => api.metadata.points?.end || { x: -1, y: -1 },
                  toDelegatedsByElementEntries,
                  (delegatedsByElementEntries: DelegatedsByElementEntry<HoverEffects, UseHoverOptions>[]) => {
                    for (const { delegateds } of delegatedsByElementEntries) {
                      for (const delegated of delegateds ?? []) {
                        delegated
                          .options
                          .onOut?.(api)
                      }
                    }
                  },
                )(),
              }),
            },
          },
        },
      }),
    }
  ) as unknown as ReturnType<ReturnType<HoverCreateOn>>

  provide(hoverInjectionKey, { createOn })
}
