import assert from "node:assert/strict";
import { describe, test } from "vite-plus/test";
import renderer from "../src/lib/astro-solid-v2/server.ts";

class MockSlotString extends String {}

describe("vendored Solid 2 Astro server renderer", () => {
  test("preserves Astro boxed SlotString values for default and named slots", async () => {
    const ctx = {
      result: {
        createAstro: () => ({}),
      },
    };
    const Component = (props: Record<string, unknown>) => [props.children, props.named];
    const { html } = await renderer.renderToStaticMarkup.call(
      ctx,
      Component as never,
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
