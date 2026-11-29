// vp migrate: merged .oxlintrc.json (18e568c1c82eeb319e4b419123bcd2f1).
import { defineConfig } from "vite-plus";

export default defineConfig({
  // Astro resolves the tsconfig `~/*` alias only in its own Vite instance; this
  // lets `vp test` resolve it too.
  resolve: {
    tsconfigPaths: true,
  },
  fmt: {
    printWidth: 100,
    tabWidth: 2,
    useTabs: false,
    endOfLine: "lf",
    semi: true,
    singleQuote: false,
    jsxSingleQuote: false,
    quoteProps: "as-needed",
    trailingComma: "all",
    bracketSpacing: true,
    bracketSameLine: false,
    arrowParens: "always",
    ignorePatterns: ["**/*.geojson"],
  },
  lint: {
    plugins: ["typescript", "import"],
    categories: {
      correctness: "error",
      suspicious: "warn",
      perf: "warn",
      style: "off",
    },
    rules: {
      "import/no-unassigned-import": "off",
      "typescript/triple-slash-reference": "off",
      "no-unused-expressions": "off",
      "no-unassigned-vars": "off",
      "no-shadow": "off",
      "vite-plus/prefer-vite-plus-imports": "error",
    },
    options: {
      typeAware: true,
      typeCheck: true,
    },
    jsPlugins: [
      {
        name: "vite-plus",
        specifier: "vite-plus/oxlint-plugin",
      },
    ],
  },
  run: {
    tasks: {
      sync: {
        command: "astro sync",
      },
      check: {
        command: "vp check",
        dependsOn: ["sync"],
      },
      typecheck: {
        command: "vp check --no-fmt --no-lint",
        dependsOn: ["sync"],
      },
      "test:run": {
        command: "vp test run",
      },
      "build:site": {
        command: ["astro build", "node scripts/rasterize-covers.ts"],
      },
    },
  },
  staged: {
    "*": "vp check --fix",
  },
});
