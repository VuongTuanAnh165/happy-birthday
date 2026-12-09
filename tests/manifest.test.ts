import { describe, it, expect } from 'vitest'
import { buildManifestEntries } from '../scripts/sync-media-manifest.mjs'

describe('buildManifestEntries (Review Focus #1: Vercel static manifest)', () => {
  it('sorts numeric filenames naturally, ignores non-media files, and assigns stable IDs', () => {
    const entries = buildManifestEntries({
      images: ['10.webp', '2.webp', '1.webp', '.DS_Store', 'notes.txt'],
      videos: ['12.mp4', '3.mp4', '1.mp4', 'thumbs.db'],
    })
    expect(entries.map(e => e.id)).toEqual(['img-1', 'img-2', 'img-10', 'vid-1', 'vid-3', 'vid-12'])
    expect(entries[0]).toEqual({
      id: 'img-1',
      kind: 'image',
      src: '/media/images/1.webp',
      filename: '1.webp',
    })
    expect(entries[3].src).toBe('/media/videos/1.mp4')
  })
})
