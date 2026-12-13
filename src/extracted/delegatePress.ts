import {
  provide,
  ref,
  type InjectionKey,
  type Ref,
  type onMounted,
  type onScopeDispose,
  type watch,
} from 'vue'
import {
  pipe,
  every,
  findIndex,
  find,
  at,
} from 'lazy-collections'
import {
  createPointerpress,
  createKeypress,
  type PointerpressType,
  type PointerpressMetadata,
  type KeypressType,
  type KeypressMetadata,
  type PointerpressOptions,
  type KeypressOptions,
  type PointerpressHookApi,
  type KeypressHookApi,
  createSlice,
  createFilter,
  type RecognizeableOptions,
} from '@baleada/logic'
import {
  defineRecognizeableEffect,
  on,
  type OnEffectConfig,
} from '../affordances'
import {
  type UsePressOptions,
  type PressStatus,
} from '../extensions'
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

export type PressCreateOn = (scoped: {
  watch: typeof watch,
  onMounted: typeof onMounted,
  onScopeDispose: typeof onScopeDispose,
  options: UsePressOptions,
}) => typeof on<
  Ref<SupportedElement>,
  'recognizeable',
  PointerpressMetadata | KeypressMetadata
>

type PressEffects = {
  recognizeable: (
    | OnEffectConfig<Ref<SupportedElement>, PointerpressType, PointerpressMetadata>
    | OnEffectConfig<Ref<SupportedElement>, KeypressType, KeypressMetadata>
  ),
}

export const pressInjectionKey: InjectionKey<PressInjection> = Symbol('Press')

type PressInjection = { createOn: PressCreateOn, getStatus: () => PressStatus }

export const supportedPointerOptions: (keyof Pick<PointerpressOptions, 'onDown' | 'onMove' | 'onOut' | 'onUp'>)[] = ['onDown', 'onMove', 'onOut', 'onUp']
export const supportedKeyboardOptions: (keyof Pick<KeypressOptions, 'onDown' | 'onUp'>)[] = ['onDown', 'onUp']

export const defaultPressInjection: PressInjection = {
  createOn: () => on,
  getStatus: () => 'released',
}

export type DelegatePressOptions = {
  element?: SupportedElement | Ref<SupportedElement>,
  pointerpress?: {
    listenable?: {
      recognizeable?: Omit<RecognizeableOptions<PointerpressType, PointerpressMetadata>, 'effects'>,
    },
  },
  keypress?: {
    listenable?: {
      recognizeable?: Omit<RecognizeableOptions<KeypressType, KeypressMetadata>, 'effects'>,
    },
  },
}

// TODO:
// - scoped onRender instead of onMounted?
export function delegatePress (options: DelegatePressOptions = {}) {
  const { element } = options,
        { delegatedsByElement, onDelegate } = createDelegatedsByElement<PressEffects, UsePressOptions>({
          afterLastUnmap: element => candidates.delete(element),
        }),
        createOn: PressCreateOn = scoped => {
          const delegated: Delegated<PressEffects, UsePressOptions> = {
            effects: {} as PressEffects,
            options: scoped.options,
          }

          return (element, effects) => {
            onDelegate({ delegated, element, effects, scoped })

            return listenablesByType
          }
        },
        narrowedElement = element || useBody().element,
        createWithDelegatedOption = <FactoryOptions extends PointerpressOptions | KeypressOptions>(
          { pressKind, option, toElementOrDomCoordinates }: {
            pressKind: (
              Required<FactoryOptions> extends Required<PointerpressOptions> ? 'pointer' :
                Required<FactoryOptions> extends Required<KeypressOptions> ? 'keyboard' :
                  never
            ),
            option: (
              Required<FactoryOptions> extends Required<PointerpressOptions> ? typeof supportedPointerOptions[number] :
                Required<FactoryOptions> extends Required<KeypressOptions> ? typeof supportedKeyboardOptions[number] :
                  never
            ),
            toElementOrDomCoordinates: (
              // @ts-expect-error
              api: Parameters<FactoryOptions[typeof option]>[0]
            ) => Parameters<typeof toDelegatedsByElementEntries>[0],
          }
        ) => (
          api: (
            FactoryOptions extends Required<PointerpressOptions> ? PointerpressHookApi
              : FactoryOptions extends Required<KeypressOptions> ? KeypressHookApi
                : never
          ),
        ) => {
          const { relatedTarget: lastRelatedTarget } = api.sequence.at(-1) as PointerEvent

          status.value = (
            option !== 'onUp'
            && (
              option !== 'onOut'
              || (
                status.value === 'pressed'
                && candidates.has(lastRelatedTarget as HTMLElement)
              )
            )
          )
            ? 'pressed'
            : 'released'

          const delegatedsByElementEntries: DelegatedsByElementEntry<PressEffects, UsePressOptions>[] = (() => {
                  const delegatedsByElementEntries = pipe(
                    () => toElementOrDomCoordinates(api),
                    toDelegatedsByElementEntries,
                    candidates.size
                      ? createFilter<DelegatedsByElementEntry<PressEffects, UsePressOptions>>(
                        ({ element }) => candidates.has(element)
                      )
                      : delegatedsByElementEntries => delegatedsByElementEntries
                  )()

                  if (
                    delegatedsByElementEntries.length
                    || (
                      option !== 'onOut'
                      && !(
                        pressKind === 'pointer'
                        && option === 'onUp'
                        && (api.sequence.at(-1) as PointerEvent).pointerType === 'touch'
                      )
                    )
                  ) return delegatedsByElementEntries

                  const element = pipe(
                    at(-1),
                    event => event.target as SupportedElement,
                    target => find<SupportedElement>(
                      element => element.contains(target as SupportedElement)
                    )(candidates)
                  )(api.sequence)

                  return element
                    ? [
                      {
                        element,
                        delegateds: delegatedsByElement.get(element),
                      },
                    ]
                    : []
                })(),
                withoutInitialPointerOutSequence = (() => {
                  if (pressKind === 'keyboard') return api.sequence

                  return pipe(
                    findIndex<typeof api['sequence'][number]>(
                      event => event.type === 'pointerdown'
                    ),
                    index => createSlice(index)(api.sequence)
                  )(api.sequence)
                })()

          for (const { element, delegateds } of delegatedsByElementEntries) {
            if (option === 'onDown') candidates.add(element)

            if (
              !every<typeof api['sequence'][number]>(
                event => element.contains(event.target as HTMLElement)
              )(withoutInitialPointerOutSequence)
            ) candidates.delete(element)

            for (const delegated of delegateds ?? []) {
              // @ts-expect-error
              delegated.options[pressKind]?.[option]?.(api)
            }
          }

          if (option === 'onUp') candidates.clear()
        },
        candidates = new Set<SupportedElement>(),
        toDelegatedsByElementEntries = createToDelegatedsByElementEntries(delegatedsByElement),
        status = ref<PressStatus>('released')

  // LISTENABLES BY TYPE
  let listenablesByType = {} as ReturnType<ReturnType<PressCreateOn>>
  for (const recognizeable of ['pointerpress', 'keypress'] as const) {
    const recognizeableEffects = (() => {
      switch (recognizeable) {
        case 'pointerpress':
          return createPointerpress({
            onDown: createWithDelegatedOption<PointerpressOptions>({ pressKind: 'pointer', option: 'onDown', toElementOrDomCoordinates: toEndPoint }),
            onMove: createWithDelegatedOption<PointerpressOptions>({ pressKind: 'pointer', option: 'onMove', toElementOrDomCoordinates: toEndPoint }),
            onOut: createWithDelegatedOption<PointerpressOptions>({ pressKind: 'pointer', option: 'onOut', toElementOrDomCoordinates: toEndPoint }),
            onUp: createWithDelegatedOption<PointerpressOptions>({ pressKind: 'pointer', option: 'onUp', toElementOrDomCoordinates: toEndPoint }),
          })
        case 'keypress':
          return createKeypress(['space', 'enter'], {
            onDown: createWithDelegatedOption<KeypressOptions>({ pressKind: 'keyboard', option: 'onDown', toElementOrDomCoordinates: toTarget }),
            onUp: createWithDelegatedOption<KeypressOptions>({ pressKind: 'keyboard', option: 'onUp', toElementOrDomCoordinates: toTarget }),
          })
      }
    })() as ReturnType<typeof createPointerpress>

    const newListenablesByType = on(
      narrowedElement,
      {
        ...defineRecognizeableEffect(narrowedElement, recognizeable as 'pointerpress', {
          createEffect: ({ listenable, ...api }) => event => {
            const delegatedsByElementEntries: DelegatedsByElementEntry<PressEffects, UsePressOptions>[] = pipe(
              () => recognizeable === 'keypress'
                ? event.target as SupportedElement
                : listenable.recognizeable.metadata.points.end,
              toDelegatedsByElementEntries
            )()

            for (const { element, delegateds } of delegatedsByElementEntries) {
              if (!candidates.has(element)) continue

              for (const delegated of delegateds ?? []) {
                delegated
                  .effects
                  [`recognizeable_${recognizeable}`]
                  ?.createEffect({ listenable, ...api })(event)
              }
            }
          },
          options: {
            listenable: {
              ...options[recognizeable]?.listenable,
              recognizeable: {
                ...options[recognizeable]?.listenable?.recognizeable,
                effects: recognizeableEffects,
              },
            },
          },
        }),
      }
    )

    listenablesByType = {
      ...listenablesByType,
      ...newListenablesByType,
    }
  }

  provide(
    pressInjectionKey,
    { createOn, getStatus: () => status.value }
  )
}

function toEndPoint (api: PointerpressHookApi) {
  return api.metadata.points?.end || { x: -1, y: -1 }
}

function toTarget (api: KeypressHookApi) {
  return api.sequence.at(-1).target as SupportedElement
}
