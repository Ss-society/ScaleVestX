import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {schemaTypes} from './schemaTypes'

export default defineConfig({
  name: 'default',
  title: 'ScaleVestX CMS',

  projectId: 'kqsnfgf7',
  dataset: 'production',

  // ✅ Studio'yu https://scalevestx.com/cms altında çalıştırır
  basePath: '/cms',

  plugins: [structureTool(), visionTool()],

  schema: {
    types: schemaTypes,
  },
})
