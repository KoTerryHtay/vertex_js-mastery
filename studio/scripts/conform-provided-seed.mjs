// One-off reconciliation for the provided seed.ndjson, whose field names
// differ slightly from the implemented schema:
//   lesson.duration          -> durationSeconds (schema-required)
//   learningOutcome.icon     -> iconKey         (schema-required)
//   instructor.bio as blocks -> plain text      (schema field is `text`)
// Values are copied verbatim from the imported documents; nothing is invented.
// Idempotent: re-running makes no further changes.
import {createClient} from '@sanity/client'

const client = createClient({
  projectId: process.env.SANITY_STUDIO_PROJECT_ID,
  dataset: process.env.SANITY_STUDIO_DATASET,
  apiVersion: '2026-08-22',
  useCdn: false,
  token: process.env.SANITY_AUTH_TOKEN,
})

const blocksToText = (blocks) =>
  blocks.map((block) => (block.children ?? []).map((child) => child.text).join('')).join('\n\n')

export async function main() {
  const tx = client.transaction()
  let patched = 0

  const lessons = await client.fetch(
    '*[_type == "lesson" && defined(duration)] {_id, duration, durationSeconds}',
  )
  for (const lesson of lessons) {
    if (lesson.durationSeconds == null) {
      tx.patch(lesson._id, {set: {durationSeconds: lesson.duration}})
    }
    tx.patch(lesson._id, {unset: ['duration']})
    patched++
  }

  const courses = await client.fetch('*[_type == "course"] {_id, learningOutcomes}')
  for (const course of courses) {
    const outcomes = (course.learningOutcomes ?? []).map((outcome) => {
      if (outcome.icon != null && outcome.iconKey == null) {
        const {icon, ...rest} = outcome
        return {...rest, iconKey: icon}
      }
      return outcome
    })
    if (JSON.stringify(outcomes) !== JSON.stringify(course.learningOutcomes)) {
      tx.patch(course._id, {set: {learningOutcomes: outcomes}})
      patched++
    }
  }

  const instructors = await client.fetch('*[_type == "instructor"] {_id, bio}')
  for (const instructor of instructors) {
    if (Array.isArray(instructor.bio)) {
      tx.patch(instructor._id, {set: {bio: blocksToText(instructor.bio)}})
      patched++
    }
  }

  if (patched > 0) {
    const result = await tx.commit()
    console.log(`Committed ${result.documentIds.length} document ids after patching ${patched}.`)
  } else {
    console.log('Nothing to patch; dataset already conforms.')
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
