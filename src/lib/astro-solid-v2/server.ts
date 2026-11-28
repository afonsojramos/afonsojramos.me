// Vendored from withastro/astro packages/renderers/solid-js/src/server.ts
// (main @ 2ea59fd336e9). Remove once @astrojs/solid-js@8.0.0 is published on npm.
import {
  createComponent,
  generateHydrationScript,
  type JSX,
  NoHydration,
  renderToStream,
  ssr,
} from "@solidjs/web";
import { provideRequestEvent } from "@solidjs/web/storage";
import { getContext, incrementId } from "./context.ts";
import type { RendererContext } from "./types.ts";

type SolidComponent = (props: Record<string, unknown>) => JSX.Element;
type RenderStreamOptions = NonNullable<Parameters<typeof renderToStream>[1]>;
type RenderManifest = RenderStreamOptions["manifest"];

function isSolidComponent(value: unknown): value is SolidComponent {
  return typeof value === "function";
}

function isManifestLoader(value: unknown): value is () => RenderManifest {
  return typeof value === "function";
}

const escapeSlotName = (str: string) =>
  str.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const slotName = (str: string) =>
  str.trim().replace(/[-_]([a-z])/g, (_, w: string) => w.toUpperCase());

// Astro passes slot contents as boxed `SlotString` (extends `String`), not just primitive strings.
const slotHtml = (value: unknown): string => {
  if (typeof value === "string") return value;
  if (value instanceof String) return value.valueOf();
  return "";
};

type RenderExtras = {
  loadManifest: (() => RenderManifest) | null;
};

let renderExtras: Promise<RenderExtras> | undefined;
function getRenderExtras(): Promise<RenderExtras> {
  return (renderExtras ??= (async () => {
    let loadManifest: RenderExtras["loadManifest"] = null;
    try {
      // Keep the specifier literal so Vite resolves the integration's virtual
      // module; a computed specifier is left unresolved in the bundle.
      const mod: unknown = await import("virtual:astro-solid-manifest");
      if (
        typeof mod === "object" &&
        mod !== null &&
        "loadManifest" in mod &&
        isManifestLoader(mod.loadManifest)
      ) {
        loadManifest = mod.loadManifest;
      }
    } catch {
      // Outside Vite (e.g. Container API), proceed without asset manifest.
    }
    return { loadManifest };
  })());
}

const checkCache = new WeakMap<object, boolean>();

const STYLE_OR_LINK_RE = /<style\b[^>]*>[\s\S]*?<\/style>|<link\b[^>]*>/gi;

function extractIslandStyles(head: string, seen: Set<string>): string {
  let out = "";
  for (const tag of head.match(STYLE_OR_LINK_RE) ?? []) {
    let key: string;
    if (tag.startsWith("<link")) {
      if (!/rel=(?:"stylesheet"|'stylesheet'|stylesheet\b)/i.test(tag)) continue;
      const href = /href=(?:"([^"]*)"|'([^']*)')/i.exec(tag);
      key = href ? (href[1] ?? href[2] ?? tag) : tag;
    } else {
      const devId = /data-vite-dev-id=(?:"([^"]*)"|'([^']*)')/i.exec(tag);
      key = devId ? (devId[1] ?? devId[2] ?? tag) : tag;
    }
    if (seen.has(key)) continue;
    seen.add(key);
    out += tag;
  }
  return out;
}

async function check(
  this: RendererContext,
  Component: unknown,
  props: Record<string, unknown>,
  children: Record<string, unknown>,
) {
  if (!isSolidComponent(Component)) return false;
  const cached = checkCache.get(Component);
  if (cached !== undefined) return cached;

  let result = false;
  if (Component.name === "QwikComponent") {
    result = false;
  } else {
    let componentStr = "";
    try {
      componentStr = Function.prototype.toString.call(Component);
    } catch {
      // Proxy-based components may throw on toString.
    }
    if (componentStr.includes("$$payload") || componentStr.includes("$$renderer")) {
      result = false;
    } else {
      let errored = false;
      try {
        const { html } = await renderToStaticMarkup.call(this, Component, props, children, {
          renderStrategy: "probe",
          onProbeError() {
            errored = true;
          },
        });
        result = typeof html === "string" && !errored;
      } catch {
        result = false;
      }
    }
  }

  checkCache.set(Component, result);
  return result;
}

async function renderToStaticMarkup(
  this: RendererContext,
  Component: SolidComponent,
  props: Record<string, unknown>,
  { default: children, ...slotted }: Record<string, unknown>,
  metadata?: Record<string, unknown>,
) {
  const ctx = getContext(this.result);
  const renderId = metadata?.hydrate ? incrementId(ctx) : "";
  const needsHydrate = metadata?.astroStaticSlot ? !!metadata.hydrate : true;
  const tagName = needsHydrate ? "astro-slot" : "astro-static-slot";
  const isProbe = metadata?.renderStrategy === "probe";

  const renderFn = () => {
    const slots: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(slotted)) {
      const name = slotName(key);
      slots[name] = ssr(
        `<${tagName} name="${escapeSlotName(name)}">${slotHtml(value)}</${tagName}>`,
      );
    }
    const newProps = {
      ...props,
      ...slots,
      children: children != null ? ssr(`<${tagName}>${slotHtml(children)}</${tagName}>`) : children,
    };

    const value = createComponent(Component, newProps);
    if (value != null && typeof value === "object" && "$$typeof" in value) {
      throw new Error("Not a Solid component: rendered a foreign framework vnode");
    }

    if (needsHydrate) return value;
    return createComponent(NoHydration, {
      get children() {
        return value;
      },
    });
  };

  let errored = false;
  let renderError: unknown;
  let head = "";
  const doRender = async () => {
    const { loadManifest } = await getRenderExtras();
    return renderToStream(renderFn, {
      renderId,
      noScripts: !needsHydrate || isProbe,
      manifest: loadManifest?.(),
      onError(err: unknown, context?: { handling?: string }) {
        if (context?.handling !== undefined && context.handling !== "failed") return;
        if (isProbe) {
          if (typeof metadata?.onProbeError === "function") metadata.onProbeError();
        } else if (!errored) {
          errored = true;
          renderError = err;
        }
      },
      onHead: isProbe
        ? () => {}
        : (h: string) => {
            head += h;
          },
    });
  };

  const request = this.result?.request;
  if (request && !ctx.event) {
    const astroGlobal = this.result.createAstro({}, null) as { locals?: Record<string, unknown> };
    ctx.event = { request, locals: astroGlobal.locals ?? {} };
  }
  const componentHtml = await (ctx.event ? provideRequestEvent(ctx.event, doRender) : doRender());
  if (errored) throw renderError;

  const styles = head && !isProbe ? extractIslandStyles(head, ctx.styles) : "";

  return {
    attrs: {
      "data-solid-render-id": renderId,
    },
    html: styles + componentHtml,
  };
}

const renderer = {
  name: "@astrojs/solid",
  check,
  renderToStaticMarkup,
  supportsAstroStaticSlot: true,
  renderHydrationScript: () => generateHydrationScript(),
};

export default renderer;
