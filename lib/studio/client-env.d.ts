// Vite replaces import.meta.env.SSR at build time; declared here because vite/client types are not loaded.
interface ImportMeta{readonly env:{readonly SSR:boolean}}
