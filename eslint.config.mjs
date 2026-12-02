import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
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
  // Layer rules derived from ADR-002 (frontend structure) and ADR-004 (content
  // as data). Regexes match relative specifiers and the `@/*` alias.
  {
    files: ["content/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex:
                "^(\\.{1,2}/)+(.*/)?(components|app)(/|$)|^@/(components|app)(/|$)",
              message:
                "content/ is data (ADR-004): it must not import components/ or app/.",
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
              regex: "^(\\.{1,2}/)+(.*/)?app(/|$)|^@/app(/|$)",
              message:
                "components/ must not import from app/ (ADR-002): routes depend on components, not the reverse.",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
