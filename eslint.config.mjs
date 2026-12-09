import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import path from "node:path";
import { fileURLToPath } from "node:url";
import js from "@eslint/js";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const compat = new FlatCompat({
  baseDirectory: __dirname,
  recommendedConfig: js.configs.recommended,
  allConfig: js.configs.all
});

export default defineConfig([
  globalIgnores([
    "node_modules/",
  ]),
  {
    extends: compat.extends("eslint:recommended"),

    rules: {
      "array-callback-return": "error",
      "brace-style": ["error", "1tbs", {
        allowSingleLine: true,
      }],
      "consistent-this": ["error", "self"],
      "curly": "error",
      "dot-notation": "error",
      "eol-last": "error",
      "indent": ["error", 2],
      "keyword-spacing": "error",
      "linebreak-style": ["error", "unix"],
      "new-cap": "error",
      "no-array-constructor": "error",
      "no-bitwise": "error",
      "no-caller": "error",
      "no-eq-null": "error",
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-iterator": "error",
      "no-loop-func": "error",
      "no-multi-spaces": "error",
      "no-multi-str": "error",
      "no-new": "error",
      "no-new-func": "error",
      "no-new-object": "error",
      "no-new-wrappers": "error",
      "no-proto": "error",
      "no-script-url": "error",
      "no-shadow": "error",
      "no-shadow-restricted-names": "error",
      "no-tabs": "error",
      "no-trailing-spaces": "error",
      "no-unused-expressions": "error",
      "no-unused-vars": ["error", {
        caughtErrors: "none"
      }],
      "no-var": "error",
      "preserve-caught-error": "off",
      "radix": "error",
      "require-unicode-regexp": "error",
      "semi": "error",
      "space-before-blocks": "error",
      "space-in-parens": "error",
      "space-unary-ops": ["error", {
        words: true,
        nonwords: false,
      }],
    }
  },
  {
    files: ["src/**", "dist/*/**"],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.webextensions,
      },
      ecmaVersion: 2022
    }
  },
  {
    files: ["safari/Just the Links — EFF's AI Overview Blocker/Shared (App)/Resources/Script.js"],
    languageOptions: {
      globals: {
        ...globals.browser,
        webkit: "readonly"
      }
    }
  }
]);
