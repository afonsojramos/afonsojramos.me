import assert from "node:assert/strict";
import { cn } from "cn";
import { describe, test } from "vite-plus/test";
import { buttonVariants } from "../src/components/ui/button-variants.ts";

const classes = (value: string) => value.split(/\s+/).sort();

describe("buttonVariants", () => {
  // LoginForm passes this combination to UI SDK's Button without `cn`.
  test("gives the login submit button no conflicting classes", () => {
    const raw = buttonVariants({ variant: "inverse", size: "block" });
    assert.deepEqual(classes(raw), classes(cn(raw)));
  });

  test("sets exactly one display class per variant", () => {
    for (const variant of [
      "default",
      "destructive",
      "outline",
      "secondary",
      "ghost",
      "link",
      "subtle",
      "inverse",
    ] as const) {
      const display = classes(buttonVariants({ variant })).filter((name) =>
        ["flex", "inline-flex", "block", "inline-block", "grid"].includes(name),
      );
      assert.equal(display.length, 1, `${variant}: ${display.join(" ")}`);
    }
  });
});
