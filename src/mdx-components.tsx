import type { AnchorHTMLAttributes } from 'react'
import type { MDXComponents } from 'mdx/types'
import { ExperimentPrompt } from '@/features/lab/ExperimentPrompt.tsx'
import { ExperimentTrial, ExperimentTrialGroup } from '@/features/lab/ExperimentTrial.tsx'

function MdxLink(props: AnchorHTMLAttributes<HTMLAnchorElement>) {
  const href = props.href ?? ''
  const external = href.startsWith('http://') || href.startsWith('https://')
  return <a {...props} rel={external ? 'noreferrer' : props.rel} />
}

export function useMDXComponents(components: MDXComponents = {}): MDXComponents {
  return {
    ...components,
    a: MdxLink,
    ExperimentPrompt,
    ExperimentTrial,
    ExperimentTrials: ExperimentTrialGroup,
  }
}
