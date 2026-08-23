import {PlayIcon} from '@sanity/icons'
import {defineArrayMember, defineField, defineType} from 'sanity'

export const lesson = defineType({
  name: 'lesson',
  title: 'Lesson',
  type: 'document',
  icon: PlayIcon,
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      validation: (rule) => rule.required().max(120),
    }),
    defineField({
      name: 'slug',
      type: 'slug',
      options: {source: 'title'},
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'videoUrl',
      description: 'YouTube, Vimeo or Bunny embed URL.',
      type: 'url',
      validation: (rule) =>
        rule.required().uri({scheme: ['http', 'https']}),
    }),
    defineField({
      name: 'thumbnail',
      description: 'Poster frame; falls back to the course cover when unset.',
      type: 'image',
      options: {hotspot: true},
      fields: [defineField({name: 'alt', type: 'string'})],
    }),
    defineField({
      name: 'durationSeconds',
      title: 'Duration (seconds)',
      description: 'Drives derived labels like “18h 24m” and “45m”.',
      type: 'number',
      validation: (rule) => rule.required().min(1),
    }),
    defineField({
      name: 'freePreview',
      title: 'Free preview',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'studentCount',
      description: 'For display only.',
      type: 'number',
      validation: (rule) => rule.min(0),
    }),
    defineField({
      name: 'notes',
      description: 'Rich text notes shown on the lesson Notes tab.',
      type: 'array',
      of: [
        defineArrayMember({type: 'block'}),
      ],
    }),
    defineField({
      name: 'keyPoints',
      title: 'Key points',
      description: 'Powers the “In this lesson you will” list.',
      type: 'array',
      of: [defineArrayMember({type: 'string'})],
      validation: (rule) => rule.max(8),
    }),
    defineField({
      name: 'proTip',
      type: 'text',
      rows: 2,
      validation: (rule) => rule.max(200),
    }),
    defineField({
      name: 'resources',
      type: 'array',
      of: [defineArrayMember({type: 'lessonResource'})],
    }),
  ],
})
