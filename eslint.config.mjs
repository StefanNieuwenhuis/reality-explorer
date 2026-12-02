import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Source files covered by the maintainability and layer rules (AUT-09b).
const SOURCE = "{js,jsx,mjs,cjs,ts,tsx}";

// Builds the static-import and dynamic-import() restrictions for one layer.
// `regex` matches relative or `@/` specifiers containing a restricted folder
// segment, so `..` round trips such as `@/components/../app/page` are caught
// too. Dynamic imports are checked only for string-literal specifiers; the
// esquery regex syntax cannot contain `/`, hence `\x2f`. A nested folder with
// a restricted name (for example `./app/x`) is a known false positive.
function layerRule(folders, message) {
  const regex = `^(\\.{1,2}\\x2f|@\\x2f)(.*\\x2f)?(${folders})(\\x2f|$)`;
  return {
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          { regex: regex.replaceAll("\\x2f", "/"), message },
        ],
      },
    ],
    "no-restricted-syntax": [
      "error",
      {
        selector: `ImportExpression > Literal.source[value=/${regex}/]`,
        message,
      },
    ],
  };
}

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
    files: [`**/*.${SOURCE}`],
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
  // Circular imports (AUT-09b), using the import plugin already shipped with
  // eslint-config-next. Type-only imports are ignored by the rule.
  {
    files: [`**/*.${SOURCE}`],
    rules: { "import/no-cycle": ["error", { ignoreExternal: true }] },
  },
  // Layer rules for AUT-09b (issue #132), following the content-as-data and
  // routes-over-components structure.
  {
    files: [`content/**/*.${SOURCE}`],
    rules: layerRule(
      "components|app",
      "content/ is data: it must not import components/ or app/ (AUT-09b layer rule).",
    ),
  },
  {
    files: [`components/**/*.${SOURCE}`],
    rules: layerRule(
      "app",
      "components/ must not import from app/: routes depend on components, not the reverse (AUT-09b layer rule).",
    ),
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
