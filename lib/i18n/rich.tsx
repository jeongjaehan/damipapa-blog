import { Fragment, type ReactNode } from 'react'

/** 번역문의 `{name}` 자리에 React 노드를 끼워 넣는다. 예: renderRich(t.raw('insp.headline'), { tags: <Link/> }) */
export function renderRich(template: string, nodes: Record<string, ReactNode>): ReactNode {
  return template.split(/(\{\w+\})/).map((part, i) => {
    const name = /^\{(\w+)\}$/.exec(part)?.[1]
    return <Fragment key={i}>{name && name in nodes ? nodes[name] : part}</Fragment>
  })
}
