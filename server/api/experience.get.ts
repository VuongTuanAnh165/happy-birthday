import { defineEventHandler } from 'h3'
import { DEFAULT_STORY } from '../../shared/default-story'
import { MEDIA_MANIFEST } from '../../shared/generated/media-manifest'
import { getExperienceStore } from '../utils/firebaseAdmin'
import { mergeExperiencePayload } from '../utils/experienceSchemas'

export default defineEventHandler(async () => {
  const store = getExperienceStore()
  const [storyOverrides, mediaOverrides] = await Promise.all([
    store.getStoryOverrides(),
    store.getMediaOverrides(),
  ])

  return mergeExperiencePayload(DEFAULT_STORY, storyOverrides, MEDIA_MANIFEST, mediaOverrides)
})
