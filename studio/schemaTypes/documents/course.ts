import {RocketIcon} from '@sanity/icons'
import {defineArrayMember, defineField, defineType} from 'sanity'

const LEVELS = [
  {title: 'Beginner', value: 'beginner'},
  {title: 'Intermediate', value: 'intermediate'},
  {title: 'Advanced', value: 'advanced'},
]

export const course = defineType({
  name: 'course',
  title: 'Course',
  type: 'document',
  icon: RocketIcon,
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      validation: (rule) => rule.required().max(80),
    }),
    defineField({
      name: 'slug',
      type: 'slug',
      options: {source: 'title'},
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'summary',
      description: 'Marketing description shown on cards and the course page.',
      type: 'text',
      rows: 3,
      validation: (rule) => rule.required().max(400),
    }),
    defineField({
      name: 'coverImage',
      type: 'image',
      options: {hotspot: true},
      fields: [defineField({name: 'alt', type: 'string'})],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'icon',
      title: 'Icon',
      description: 'Small mark used on catalog and search result cards.',
      type: 'image',
    }),
    defineField({
      name: 'level',
      type: 'string',
      options: {list: LEVELS, layout: 'radio'},
      initialValue: 'beginner',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'price',
      description: 'Display price in USD.',
      type: 'number',
      validation: (rule) => rule.min(0),
    }),
    defineField({
      name: 'popular',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'studentCount',
      description: 'For display only, e.g. 2100 renders as “2.1k students”.',
      type: 'number',
      validation: (rule) => rule.min(0),
    }),
    defineField({
      name: 'learningOutcomes',
      title: 'Learning outcomes',
      description: 'Powers the “What you’ll learn” section.',
      type: 'array',
      of: [defineArrayMember({type: 'learningOutcome'})],
      validation: (rule) => rule.min(1).error('Add at least one learning outcome'),
    }),
    defineField({
      name: 'instructor',
      type: 'reference',
      to: [{type: 'instructor'}],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'category',
      type: 'reference',
      to: [{type: 'category'}],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'modules',
      title: 'Modules',
      description: 'Ordered — module numbers derive from this order.',
      type: 'array',
      of: [defineArrayMember({type: 'module'})],
      validation: (rule) => rule.min(1).error('A course needs at least one module'),
    }),
  ],
})
