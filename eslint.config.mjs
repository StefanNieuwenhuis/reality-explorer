import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Inline eslint-disable comments are ignored (and reported), so exceptions
  // can only be added through the guarded eslint-suppressions.json baseline.
  { linterOptions: { noInlineConfig: true } },
  // Maintainability thresholds (AUT-09b). Existing violations are baselined in
  // eslint-suppressions.json; new ones fail. The baseline may only shrink
  // (checked in CI).
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      complexity: ["error", 15],
      "max-depth": ["error", 4],
      "max-params": ["error", 4],
      "max-lines": [
        "error",
        { max: 400, skipBlankLines: true, skipComments: true },
      ],
      "max-lines-per-function": [
        "error",
        { max: 150, skipBlankLines: true, skipComments: true },
      ],
    },
  },
  // Layer rules for AUT-09b (issue #132), following the content-as-data and
  // routes-over-components structure. Patterns match any relative or `@/`
  // specifier containing a restricted folder segment, so `..` round trips such
  // as `@/components/../app/page` are caught too. A nested folder with a
  // restricted name (for example `./app/x`) is a known false positive.
  {
    files: ["content/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^(\\.{1,2}/|@/)(.*/)?(components|app)(/|$)",
              message:
                "content/ is data: it must not import components/ or app/ (AUT-09b layer rule).",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^(\\.{1,2}/|@/)(.*/)?app(/|$)",
              message:
                "components/ must not import from app/: routes depend on components, not the reverse (AUT-09b layer rule).",
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
