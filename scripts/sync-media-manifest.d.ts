import type { ManifestMediaEntry } from '../shared/types/experience'

export function buildManifestEntries(files: {
  images?: string[]
  videos?: string[]
}): ManifestMediaEntry[]

export function syncMediaManifest(rootDir?: string): ManifestMediaEntry[]
