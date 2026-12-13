import type { Ref } from 'vue'
import {
  delegateHover,
  type DelegateHoverOptions,
} from './delegateHover'
import {
  delegatePress,
  type DelegatePressOptions,
} from './delegatePress'
import { delegateFocus } from './delegateFocus'
import type { SupportedElement } from './toRenderedKind'

export type DelegateOptions = {
  element?: Ref<SupportedElement>,
  hover?: Omit<DelegateHoverOptions, 'element'>,
  press?: Omit<DelegatePressOptions, 'element'>,
}

export function delegate (options: DelegateOptions = {}) {
  const { element, hover, press } = options

  return {
    hover: delegateHover({ ...hover, element }),
    press: delegatePress({ ...press, element }),
    focus: delegateFocus({ element }),
  }
}
