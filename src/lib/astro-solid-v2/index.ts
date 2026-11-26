// Temporary vendored Astro SolidJS 2.0 integration adapted from withastro/astro
// packages/integrations/solid + packages/renderers/solid-js (main @ 2ea59fd336e9).
// Replace with `@astrojs/solid-js@^8.0.0` in astro.config.ts once PR #18783 publishes.
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import solid, { type Options as ViteSolidPluginOptions } from "@solidjs/vite-plugin";
import type { AstroIntegration } from "astro";
import type { Plugin, PluginOption } from "vite-plus";

export type Options = Pick<ViteSolidPluginOptions, "include" | "exclude" | "compiler">;

type ManifestSource = {
  command: string;
  clientDirs: string[];
  serverDir: string | null;
  base: string;
};

const VIRTUAL_MANIFEST_ID = "virtual:astro-solid-manifest";
const RESOLVED_VIRTUAL_MANIFEST_ID = `\0${VIRTUAL_MANIFEST_ID}`;
const MANIFEST_REGISTRY_KEY = "@astrojs/solid-js:client-manifest";
const PERSISTED_MANIFEST_NAME = "solid-manifest.json";

function manifestRegistryKey(manifestSource: ManifestSource): string {
  return `${MANIFEST_REGISTRY_KEY}:${manifestSource.clientDirs[0] ?? ""}`;
}

function configEnvironmentPlugin(manifestSource: ManifestSource): Plugin {
  return {
    name: "astro-solid-v2:config-environment",
    configEnvironment(environmentName) {
      if (environmentName === "client") {
        return {
          build: { manifest: true },
          optimizeDeps: {
            exclude: ["@ui-sdk/core"],
          },
        };
      }
      return {
        resolve: {
          // Ensure Solid libraries shipping `"solid"` JSX exports compile through
          // Vite + @solidjs/vite-plugin in SSR/prerender environments.
          noExternal: ["@ui-sdk/solid", "@ui-sdk/core"],
        },
      };
    },
    resolveId(id) {
      return id === VIRTUAL_MANIFEST_ID ? RESOLVED_VIRTUAL_MANIFEST_ID : undefined;
    },
    load(id) {
      if (id !== RESOLVED_VIRTUAL_MANIFEST_ID) return undefined;
      if (manifestSource.command !== "build") {
        return (
          `import manifest from 'virtual:solid-manifest';\n` +
          `export function loadManifest() { return manifest; }\n`
        );
      }
      const fileCandidates = [
        ...(manifestSource.serverDir
          ? [JSON.stringify(manifestSource.serverDir + PERSISTED_MANIFEST_NAME)]
          : []),
        `new URL(${JSON.stringify(`./${PERSISTED_MANIFEST_NAME}`)}, import.meta.url)`,
        `new URL(${JSON.stringify(`../${PERSISTED_MANIFEST_NAME}`)}, import.meta.url)`,
      ].map((candidate) => `() => ${candidate}`);

      return (
        `import { readFileSync } from 'node:fs';\n` +
        `const base = ${JSON.stringify(manifestSource.base)};\n` +
        `let manifest;\n` +
        `export function loadManifest() {\n` +
        `  if (manifest !== undefined) return manifest;\n` +
        `  manifest = globalThis[Symbol.for(${JSON.stringify(manifestRegistryKey(manifestSource))})];\n` +
        `  if (manifest === undefined) {\n` +
        `    for (const candidate of [${fileCandidates.join(", ")}]) {\n` +
        `      try {\n` +
        `        manifest = JSON.parse(readFileSync(candidate(), 'utf-8'));\n` +
        `        break;\n` +
        `      } catch {}\n` +
        `    }\n` +
        `  }\n` +
        `  if (manifest == null) return (manifest = null);\n` +
        `  manifest._base = base;\n` +
        `  return manifest;\n` +
        `}\n`
      );
    },
    writeBundle: {
      sequential: true,
      async handler() {
        if (this.environment.name !== "client") return;
        const candidates = await Promise.allSettled(
          manifestSource.clientDirs.map((dir) =>
            readFile(join(dir, ".vite/manifest.json"), "utf-8"),
          ),
        );
        const match = candidates.find(
          (result): result is PromiseFulfilledResult<string> => result.status === "fulfilled",
        );
        if (!match) return;
        const raw = match.value;
        (globalThis as Record<symbol, unknown>)[Symbol.for(manifestRegistryKey(manifestSource))] =
          JSON.parse(raw);
        if (manifestSource.serverDir) {
          await writeFile(join(manifestSource.serverDir, PERSISTED_MANIFEST_NAME), raw);
        }
      },
    },
  };
}

export default function astroSolidV2(options: Options = {}): AstroIntegration {
  const manifestSource: ManifestSource = {
    command: "dev",
    clientDirs: [],
    serverDir: null,
    base: "/",
  };

  const clientEntrypoint = fileURLToPath(new URL("./client.ts", import.meta.url));
  const serverEntrypoint = fileURLToPath(new URL("./server.ts", import.meta.url));

  return {
    name: "@astrojs/solid-js",
    hooks: {
      "astro:config:setup": ({ command, addRenderer, updateConfig }) => {
        manifestSource.command = command;
        addRenderer({
          name: "@astrojs/solid-js",
          clientEntrypoint,
          serverEntrypoint,
        });
        const plugins: PluginOption[] = [
          solid({
            include: options.include,
            exclude: options.exclude,
            compiler: options.compiler,
            ssr: true,
          }),
          configEnvironmentPlugin(manifestSource),
        ];
        updateConfig({
          vite: {
            plugins: plugins as unknown as NonNullable<
              Parameters<typeof updateConfig>[0]["vite"]
            >["plugins"],
          },
        });
      },
      "astro:config:done": ({ config }) => {
        manifestSource.clientDirs = [
          ...new Set([fileURLToPath(config.build.client), fileURLToPath(config.outDir)]),
        ];
        manifestSource.serverDir =
          config.output === "server" ? fileURLToPath(config.build.server) : null;
        manifestSource.base = config.base;
      },
    },
  };
}
