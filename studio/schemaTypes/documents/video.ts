import {PlayIcon} from '@sanity/icons'
import {defineArrayMember, defineField, defineType} from 'sanity'

export const video = defineType({
  name: 'video',
  title: 'Video',
  type: 'document',
  icon: PlayIcon,
  description:
    'One per unique video URL. Holds chapters (table of contents) and transcript chunks. Internal lookup — never shown as a standalone result.',
  fields: [
    defineField({
      name: 'videoId',
      title: 'Video ID',
      description: 'Derived from videoUrl, sanitized for use in _id.',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'url',
      title: 'Video URL',
      description: 'Original video URL (YouTube, Vimeo or Bunny).',
      type: 'url',
      validation: (rule) => rule.required().uri({scheme: ['http', 'https']}),
    }),
    defineField({
      name: 'title',
      description: 'Optional source title for debugging.',
      type: 'string',
    }),
    defineField({
      name: 'chapters',
      title: 'Chapters (Table of Contents)',
      description: 'Clean chapter markers: label + startSeconds. Matched first.',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            defineField({
              name: 'startSeconds',
              type: 'number',
              validation: (rule) => rule.required().min(0),
            }),
            defineField({
              name: 'label',
              type: 'string',
              validation: (rule) => rule.required(),
            }),
          ],
        }),
      ],
    }),
    defineField({
      name: 'chunks',
      title: 'Transcript chunks',
      description:
        'Transcript split into short timestamped pieces. Matched only if no chapter matches. Never return the whole array to the model.',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            defineField({
              name: 'startSeconds',
              type: 'number',
              validation: (rule) => rule.required().min(0),
            }),
            defineField({
              name: 'text',
              type: 'text',
              rows: 2,
              validation: (rule) => rule.required(),
            }),
          ],
        }),
      ],
    }),
  ],
  preview: {
    select: {title: 'title', url: 'url', chapters: 'chapters'},
    prepare({title, url, chapters}) {
      const count = Array.isArray(chapters) ? chapters.length : 0
      return {
        title: title || url || 'Video',
        subtitle: `${count} chapters`,
        media: PlayIcon,
      }
    },
  },
})
