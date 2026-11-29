// Served by the integration's `astro-solid-v2:config-environment` plugin.
// `loadManifest` returns null when no client build manifest can be read
// (for example inside workerd, where the build machine's paths do not exist).
declare module "virtual:astro-solid-manifest" {
  export function loadManifest(): unknown;
}
