import {type SchemaTypeDefinition} from 'sanity'

import {category} from './documents/category'
import {course} from './documents/course'
import {instructor} from './documents/instructor'
import {lesson} from './documents/lesson'
import {learningOutcome} from './objects/learning-outcome'
import {lessonResource} from './objects/lesson-resource'
import {module as courseModule} from './objects/module'

export const schema: {types: SchemaTypeDefinition[]} = {
  types: [
    // Documents
    course,
    lesson,
    instructor,
    category,
    // Embedded objects
    courseModule,
    learningOutcome,
    lessonResource,
  ],
}
