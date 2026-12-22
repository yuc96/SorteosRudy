import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import boundaries from "eslint-plugin-boundaries";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "docs/references/**",
  ]),
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: {
      boundaries,
    },
    settings: {
      "import/resolver": {
        typescript: {
          alwaysTryTypes: true,
          project: "./tsconfig.json",
        },
      },
      "boundaries/elements": [
        { type: "app", pattern: "src/app" },
        { type: "composition", pattern: "src/composition" },
        { type: "domain", pattern: "src/modules/*/domain" },
        { type: "application", pattern: "src/modules/*/application" },
        { type: "infrastructure", pattern: "src/modules/*/infrastructure" },
        { type: "shared-domain", pattern: "src/shared/domain" },
        { type: "shared-infrastructure", pattern: "src/shared/infrastructure" },
      ],
      "boundaries/files": [{ pattern: "**/*.test.ts", category: "test" }],
    },
    rules: {
      ...boundaries.configs.recommended.rules,
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          policies: [
            {
              from: { element: { type: "app" } },
              allow: {
                to: {
                  element: {
                    types: ["app", "composition", "shared-domain"],
                  },
                },
              },
            },
            {
              from: { element: { type: "composition" } },
              allow: {
                to: {
                  element: {
                    types: [
                      "application",
                      "domain",
                      "infrastructure",
                      "shared-domain",
                      "shared-infrastructure",
                    ],
                  },
                },
              },
            },
            {
              from: { element: { type: "application" } },
              allow: {
                to: { element: { types: ["domain", "shared-domain"] } },
              },
            },
            {
              from: { element: { type: "domain" } },
              allow: {
                to: { element: { types: ["domain", "shared-domain"] } },
              },
            },
            {
              from: { element: { type: "infrastructure" } },
              allow: {
                to: {
                  element: {
                    types: [
                      "domain",
                      "infrastructure",
                      "shared-domain",
                      "shared-infrastructure",
                    ],
                  },
                },
              },
            },
            {
              from: { element: { type: "shared-domain" } },
              allow: { to: { element: { type: "shared-domain" } } },
            },
            {
              from: { element: { type: "shared-infrastructure" } },
              allow: {
                to: {
                  element: {
                    types: ["shared-domain", "shared-infrastructure"],
                  },
                },
              },
            },
            {
              from: { file: { categories: "test" } },
              allow: {
                to: {
                  element: {
                    types: [
                      "application",
                      "domain",
                      "infrastructure",
                      "shared-domain",
                    ],
                  },
                },
              },
            },
            {
              disallow: { to: { file: { categories: "test" } } },
              message: "Production code must not import test files",
            },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
