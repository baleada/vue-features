import { type SupportedElement } from './toRenderedKind'

export type Delegated<Effects, Options> = {
  effects: Effects,
  options: Options,
}

export type DelegatedsByElementEntry<Effects, Options> = {
  element: SupportedElement,
  delegateds: Set<Delegated<Effects, Options>>,
}

export function createToDelegatedsByElementEntries<Effects, Options> (
  delegatedsByElement: WeakMap<SupportedElement, Set<Delegated<Effects, Options>>>
) {
  return (elementOrDomCoordinates: SupportedElement | { x: number, y: number }): DelegatedsByElementEntry<Effects, Options>[] => {
    if (
      elementOrDomCoordinates instanceof HTMLElement
      || elementOrDomCoordinates instanceof SVGElement
    ) {
      return [{ element: elementOrDomCoordinates, delegateds: delegatedsByElement.get(elementOrDomCoordinates) }]
    }

    const { x, y } = elementOrDomCoordinates,
          delegatedsByElementEntries: DelegatedsByElementEntry<Effects, Options>[] = []

    for (const element of document.elementsFromPoint(x, y)) {
      const delegateds = delegatedsByElement.get(element as SupportedElement)

      if (!delegateds) continue

      delegatedsByElementEntries.push({
        element: element as SupportedElement,
        delegateds,
      })
    }

    return delegatedsByElementEntries
  }
}
