import { defineConfig } from 'vite'

export default defineConfig({
  base: '/parking/',
  server: { host: '127.0.0.1', port: 5188, strictPort: true },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three-core', test: /three\.core\.js/ },
            { name: 'three-webgl', test: /three\.module\.js/ },
          ],
        },
      },
    },
  },
})
