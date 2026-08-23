import {CheckmarkCircleIcon} from '@sanity/icons'
import {defineField, defineType} from 'sanity'

// Keys are mapped to lucide icons by the web app; keep in sync with
// lib/sanity/data.ts OUTCOME_ICONS when adding new ones.
const ICON_KEYS = [
  {title: 'Layers', value: 'layers'},
  {title: 'Database', value: 'database'},
  {title: 'Gauge', value: 'gauge'},
  {title: 'Cloud', value: 'cloud'},
  {title: 'Code', value: 'code'},
  {title: 'Server', value: 'server'},
  {title: 'Shield', value: 'shield'},
  {title: 'Zap', value: 'zap'},
  {title: 'Package', value: 'package'},
  {title: 'Puzzle', value: 'puzzle'},
  {title: 'Rocket', value: 'rocket'},
  {title: 'Sparkles', value: 'sparkles'},
  {title: 'Workflow', value: 'workflow'},
  {title: 'Git branch', value: 'git-branch'},
  {title: 'CPU', value: 'cpu'},
  {title: 'Globe', value: 'globe'},
]

export const learningOutcome = defineType({
  name: 'learningOutcome',
  title: 'Learning outcome',
  type: 'object',
  icon: CheckmarkCircleIcon,
  fields: [
    defineField({
      name: 'iconKey',
      title: 'Icon',
      type: 'string',
      options: {list: ICON_KEYS, layout: 'radio'},
      initialValue: 'layers',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'title',
      type: 'string',
      validation: (rule) => rule.required().max(60),
    }),
    defineField({
      name: 'description',
      type: 'text',
      rows: 2,
      validation: (rule) => rule.required().max(160),
    }),
  ],
  preview: {
    select: {title: 'title', subtitle: 'description'},
  },
})
