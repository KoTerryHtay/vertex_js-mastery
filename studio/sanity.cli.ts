import {defineCliConfig} from 'sanity/cli'

export default defineCliConfig({
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID,
    dataset: process.env.SANITY_STUDIO_DATASET,
  },
  autoUpdates: true,
  // TypeGen scans the web workspace (repo root) for GROQ queries and writes
  // the generated types next to it so `lib/sanity` stays typed.
  typegen: {
    path: '../{app,components,lib}/**/*.{ts,tsx}',
    schema: './schema.json',
    generates: '../sanity.types.ts',
  },
})
