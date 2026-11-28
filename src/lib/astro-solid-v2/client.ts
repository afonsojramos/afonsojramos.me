// Vendored from withastro/astro packages/renderers/solid-js/src/client.ts
// (main @ 2ea59fd336e9) plus the hydration fix from withastro/astro#18849.
// Remove once @astrojs/solid-js@8.0.0 (with #18849) is published on npm.
import { createComponent, hydrate, type JSX, render } from "@solidjs/web";
import { createStore, reconcile } from "solid-js";

type SetStoreFn = ReturnType<typeof createStore<Record<string, unknown>>>[1];
type SolidComponent = (props: Record<string, unknown>) => JSX.Element;

const alreadyInitializedElements = new WeakMap<Element, SetStoreFn>();

export default (element: HTMLElement) =>
  (
    Component: SolidComponent,
    props: Record<string, unknown>,
    slotted: Record<string, string>,
    { client }: { client: string },
  ) => {
    if (!element.hasAttribute("ssr")) return;
    const isHydrate = client !== "only";

    const slotsMap: Record<string, HTMLElement> = {};
    if (Object.keys(slotted).length > 0) {
      if (client !== "only") {
        const iterator = document.createTreeWalker(element, NodeFilter.SHOW_ELEMENT, (node) => {
          if (node === element) return NodeFilter.FILTER_SKIP;
          if (node.nodeName === "ASTRO-SLOT") return NodeFilter.FILTER_ACCEPT;
          if (node.nodeName === "ASTRO-ISLAND") return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_SKIP;
        });
        let slot: Node | null;
        while ((slot = iterator.nextNode())) {
          if (slot instanceof HTMLElement) {
            slotsMap[slot.getAttribute("name") || "default"] = slot;
          }
        }
      }
      for (const [key, value] of Object.entries(slotted)) {
        if (slotsMap[key]) continue;
        slotsMap[key] = document.createElement("astro-slot");
        if (key !== "default") slotsMap[key].setAttribute("name", key);
        slotsMap[key].innerHTML = value;
      }
    }

    const { default: children, ...slots } = slotsMap;
    const renderId = element.dataset.solidRenderId;
    const existingSetter = alreadyInitializedElements.get(element);
    if (existingSetter) {
      existingSetter(
        reconcile({
          ...props,
          ...slots,
          children,
        }),
      );
    } else {
      const [store, setStore] = createStore<Record<string, unknown>>({
        ...props,
        ...slots,
        children,
      });
      alreadyInitializedElements.set(element, setStore);

      const fn = () => createComponent(Component, store);

      let dispose: () => void;
      if (isHydrate) {
        // Solid records hydration completion in one page-wide `_$HY.done` flag,
        // set on a timer once the first island settles, and `hydrate()` falls
        // back to a fresh render while it is set. Each Astro island is its own
        // hydration root, so every later `client:visible` island would replace
        // its server DOM. Upstream fix: withastro/astro#18849 (issue #18810).
        const hy: unknown = Reflect.get(globalThis, "_$HY");
        if (typeof hy === "object" && hy !== null) Reflect.set(hy, "done", false);
        dispose = hydrate(fn, element, { renderId });
      } else {
        // For client:only, clear any fallback content before rendering because
        // Solid's render() appends rather than replacing existing children.
        element.innerHTML = "";
        dispose = render(fn, element);
      }
      element.addEventListener("astro:unmount", () => dispose(), { once: true });
    }
  };
