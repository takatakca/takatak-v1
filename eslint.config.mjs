import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    // Deployment bundles contain copies of source files and installed dependencies.
    "var/artifacts/**",
    "next-env.d.ts",
    // Prisma client is generated in CI before lint; do not lint it.
    "prisma/generated/**",
    "prisma/generate.cjs",
    "scripts/**",
    "deploy/**",
    "server.js",
    ".tmp-takatak-automate/**",
    // Native phone app (Expo): its own type check and tests run in .github/workflows/mobile.yml.
    "mobile/**",
  ]),
  {
    rules: {
      // React Compiler rules flag existing fetch/sync effects as errors.
      // Keep them off until those screens are rewritten; CI must stay green.
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/preserve-manual-memoization": "off",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
    },
  },
  {
    // Food Hub parses untyped third-party payloads (Uber Eats, DoorDash,
    // SkipTheDishes, Too Good To Go, Clover). Keep `any` visible as a warning
    // there instead of failing CI; everything else stays strict.
    files: [
      "src/lib/food-hub/**/*.ts",
      "src/app/api/food-hub/**/*.ts",
      "src/app/dashboard/food-hub/**/*.tsx",
    ],
    rules: {
      "@typescript-eslint/no-explicit-any": "warn",
    },
  },
]);

export default eslintConfig;
