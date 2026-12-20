import { resolve } from 'node:path'

export function contentPostsDir(cwd: string = process.cwd()): string {
  const relativeDir = process.env.CONTENT_POSTS_DIR ?? 'content/posts'
  return resolve(cwd, relativeDir)
}
