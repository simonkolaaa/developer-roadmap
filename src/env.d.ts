/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    lang: 'it' | 'en';
    originalPathname?: string;
  }
}

interface ImportMetaEnv {
  readonly GEMINI_API_KEY?: string;
  readonly PUBLIC_OLLAMA_URL?: string;
  readonly PUBLIC_APP_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
