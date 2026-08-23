import {defineQuery} from 'next-sanity'

// Shared projections -------------------------------------------------------

const courseCardProjection = /* groq */ `{
  _id,
  title,
  "slug": slug.current,
  summary,
  coverImage,
  icon,
  level,
  price,
  popular,
  studentCount,
  instructor->{name, "slug": slug.current},
  category->{title, "slug": slug.current},
  "moduleCount": count(modules),
  "lessonCount": count(modules[].lessons[]),
  "durationSeconds": math::sum(modules[].lessons[]->durationSeconds),
}`

// Queries ------------------------------------------------------------------

export const ALL_COURSES_QUERY = defineQuery(
  /* groq */ `*[_type == "course"] | order(title asc) ${courseCardProjection}`,
)

export const COURSE_BY_SLUG_QUERY = defineQuery(
  /* groq */ `*[_type == "course" && slug.current == $slug][0]{
    _id,
    title,
    "slug": slug.current,
    summary,
    coverImage,
    icon,
    level,
    price,
    popular,
    studentCount,
    learningOutcomes[]{_key, iconKey, title, description},
    instructor->{name, "slug": slug.current, photo, expertise, bio},
    category->{title, "slug": slug.current},
    modules[]{
      _key,
      title,
      summary,
      lessons[]->{
        _id,
        title,
        "slug": slug.current,
        videoUrl,
        thumbnail,
        durationSeconds,
        freePreview,
        studentCount,
      },
    },
  }`,
)

export const LESSON_BY_SLUG_QUERY = defineQuery(
  /* groq */ `*[_type == "lesson" && slug.current == $lessonSlug][0]{
    _id,
    title,
    "slug": slug.current,
    videoUrl,
    thumbnail,
    durationSeconds,
    freePreview,
    studentCount,
    notes,
    keyPoints,
    proTip,
    resources[]{_key, type, title, description, url},
  }`,
)

// Lightweight course skeleton used to place a lesson inside its parent
// course (module/lesson numbers, prev/next navigation).
export const COURSE_SKELETON_FOR_LESSON_QUERY = defineQuery(
  /* groq */ `*[_type == "course" && $lessonId in modules[].lessons[]._ref][0]{
    _id,
    title,
    "slug": slug.current,
    level,
    icon,
    studentCount,
    modules[]{
      _key,
      title,
      lessons[]->{_id, title, "slug": slug.current, durationSeconds, freePreview},
    },
  }`,
)

export const INSTRUCTOR_BY_SLUG_QUERY = defineQuery(
  /* groq */ `*[_type == "instructor" && slug.current == $slug][0]{
    _id,
    name,
    "slug": slug.current,
    photo,
    expertise,
    bio,
    "courses": *[_type == "course" && references(^._id)] | order(title asc){
      title,
      "slug": slug.current,
      summary,
      coverImage,
      icon,
      level,
      price,
      popular,
      studentCount,
    },
  }`,
)

export const ALL_CATEGORIES_QUERY = defineQuery(
  /* groq */ `*[_type == "category"] | order(title asc){
    _id,
    title,
    "slug": slug.current,
    description,
    "courseCount": count(*[_type == "course" && references(^._id)]),
  }`,
)
