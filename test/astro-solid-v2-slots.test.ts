import assert from "node:assert/strict";
import type { JSX } from "@solidjs/web";
import { describe, test } from "vite-plus/test";
import renderer from "../src/lib/astro-solid-v2/server.ts";

class MockSlotString extends String {}

function isJsxElement(value: unknown): value is JSX.Element {
  return value !== undefined;
}

describe("vendored Solid 2 Astro server renderer", () => {
  test("preserves Astro boxed SlotString values for default and named slots", async () => {
    const ctx = {
      result: {
        createAstro: () => ({}),
      },
    };
    const Component = (props: Record<string, unknown>): JSX.Element => [
      isJsxElement(props.children) ? props.children : null,
      isJsxElement(props.named) ? props.named : null,
    ];
    const { html } = await renderer.renderToStaticMarkup.call(
      ctx,
      Component,
      {},
      {
        default: new MockSlotString("<b>hello</b>"),
        named: new MockSlotString("<i>world</i>"),
      },
      { hydrate: true },
    );

    assert.match(html, /<astro-slot><b>hello<\/b><\/astro-slot>/);
    assert.match(html, /<astro-slot name="named"><i>world<\/i><\/astro-slot>/);
  });
});
