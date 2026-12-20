import { isAbsolute, relative, sep } from 'node:path'

export function isInside(parent: string, child: string): boolean {
  const pathFromParent = relative(parent, child)
  return (
    pathFromParent === '' ||
    (!pathFromParent.startsWith(`..${sep}`) &&
      pathFromParent !== '..' &&
      !isAbsolute(pathFromParent))
  )
}
