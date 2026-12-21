import type { ReactNode } from 'react'
import { Fragment } from 'react'
import type { StaticContext } from './context'

// A translation with React elements (links) in place of some of its
// {{placeholders}} (marked with private-use characters while translating), e.g. "... use the {{dynamicSearchLink}}."
export function translateWith(
  ctx: StaticContext,
  key: string,
  values: Record<string, string | number>,
  elements: Record<string, ReactNode>,
) {
  const markers = Object.fromEntries(
    Object.keys(elements).map((name) => [name, `\uE000${name}\uE001`]),
  )
  const text = ctx.t(key, { ...values, ...markers })

  return text
    .split(/\uE000(\w+)\uE001/)
    .map((part, index) => (
      <Fragment key={index}>{index % 2 === 1 ? elements[part] : part}</Fragment>
    ))
}
