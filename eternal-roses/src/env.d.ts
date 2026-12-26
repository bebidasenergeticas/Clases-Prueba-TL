/// <reference types="vite/client" />
declare module 'virtual:gift-template' {
  /** Plantilla HTML del regalo, comprimida (gzip + base64). */
  const packed: string;
  export default packed;
}
