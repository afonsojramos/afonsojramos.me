import cloudflare from "@astrojs/cloudflare";
import { satteri, satteriHeadingIdsPlugin } from "@astrojs/markdown-satteri";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import solid from "./integrations/astro-solid-v2";
import tailwind from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import calloutsPlugin from "./src/lib/markdown/callouts";
import headingAnchorsPlugin from "./src/lib/markdown/heading-anchors";
import imageCaptionsPlugin from "./src/lib/markdown/image-captions";
import tableOfContentsPlugin from "./src/lib/markdown/table-of-contents";

export default defineConfig({
  site: "https://afonsojramos.me",
  integrations: [
    mdx(),
    sitemap({
      filter: (page) => {
        const pathname = new URL(page).pathname.replace(/\/+$/, "") || "/";
        return !["/login", "/work"].includes(pathname);
      },
    }),
    solid(),
  ],

  markdown: {
    processor: satteri({
      features: { directive: true },
      mdastPlugins: [calloutsPlugin],
      hastPlugins: [
        satteriHeadingIdsPlugin,
        imageCaptionsPlugin,
        tableOfContentsPlugin,
        headingAnchorsPlugin,
      ],
    }),
  },

  redirects: {
    "/atom.xml": "/rss.xml",
    "/rss": "/rss.xml",
    "/blog/01-opening-remarks": "/blog/opening-remarks",
    "/blog/02-spicetify": "/blog/spicetify-open-source-journey",
    "/blog/03-wasm-genai": "/blog/wasm-genai",
    "/blog/04-prompt-engineering": "/blog/prompt-engineering",
    "/blog/05-elysia-vs-hono": "/blog/elysia-vs-hono-astro-cloudflare",
    "/blog/06-apple-reminders": "/blog/todo-sync-with-apple-reminders-and-outlook",
    "/blog/07-framework-defined-infrastructure": "/blog/framework-defined-infrastructure",
    "/blog/08-accidental-homelab": "/blog/accidental-homelab",
    "/blog/09-relentless-by-default": "/blog/relentless-by-default",
  },

  vite: {
    plugins: [tailwind()],
    // Dependencies the dev server would otherwise only discover mid-session, pre-bundled at startup.
    environments: {
      client: {
        optimizeDeps: {
          include: ["blockrate"],
          exclude: ["@ui-sdk/core"],
        },
      },
      ssr: {
        optimizeDeps: {
          include: ["blockrate", "hono", "astro/app/manifest", "astro/logger/json"],
        },
      },
    },
  },

  adapter: cloudflare({
    imageService: "compile",
  }),

  image: {
    // Hover-card OG previews and project favicons can come from any linked
    // site; the /_image endpoint fetches them server-side, dodging hotlink
    // protection.
    remotePatterns: [{ protocol: "https" }],
  },

  output: "server",
});
