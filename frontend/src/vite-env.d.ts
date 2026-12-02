/// <reference types="vite/client" />

// Variables de entorno propias del proyecto (solo las que empiezan con VITE_
// llegan al navegador). Se declaran para que TypeScript las tipe correctamente.
interface ImportMetaEnv {
  readonly VITE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
