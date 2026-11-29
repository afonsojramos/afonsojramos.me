import type { RendererContext } from "./types.ts";

type Context = {
  id: string;
  c: number;
  /** Style dedupe keys already emitted into an island on this page render. */
  styles: Set<string>;
  /**
   * Solid request event for this page render (`getRequestEvent()`), shared
   * across islands so server functions called during SSR see one `locals`.
   */
  event?: { request: Request; locals: Record<string, unknown> };
};

const contexts = new WeakMap<RendererContext["result"], Context>();

export function getContext(result: RendererContext["result"]): Context {
  const existing = contexts.get(result);
  if (existing) return existing;
  const ctx: Context = {
    c: 0,
    styles: new Set<string>(),
    get id() {
      return `s${this.c.toString()}`;
    },
  };
  contexts.set(result, ctx);
  return ctx;
}

export function incrementId(ctx: Context): string {
  const id = ctx.id;
  ctx.c++;
  return id;
}
