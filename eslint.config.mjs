import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import firebaseRulesPlugin from "@firebase/eslint-plugin-security-rules";

const eslintConfig = [
  {
    ignores: ["dist/**/*", "node_modules/**", ".next/**", "out/**", "build/**", "next-env.d.ts", "examples/**", "skills", "public/**", ".tools/**"],
  },
  ...nextCoreWebVitals,
  ...nextTypescript,
  firebaseRulesPlugin.configs["flat/recommended"],
  {
    files: ["**/*.{js,jsx,ts,tsx,mjs,cjs}"],
    rules: {
      // TypeScript rules — progressively re-enabled as warnings
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": "warn",
      "@typescript-eslint/ban-ts-comment": "warn",

      // TypeScript rules — kept off (too noisy to fix immediately)
      "@typescript-eslint/no-non-null-assertion": "off",
      "@typescript-eslint/prefer-as-const": "off",
      "@typescript-eslint/no-unused-disable-directive": "off",

      // React rules
      "react-hooks/exhaustive-deps": "warn",
      "react-hooks/purity": "off",
      "react/no-unescaped-entities": "off",
      "react/display-name": "off",
      "react/prop-types": "off",
      "react-compiler/react-compiler": "off",

      // Next.js rules
      "@next/next/no-img-element": "off",
      "@next/next/no-html-link-for-pages": "off",

      // General JavaScript rules — progressively re-enabled as warnings
      "prefer-const": "warn",
      "no-console": "warn",
      "no-empty": "warn",
      "no-unreachable": "warn",

      // General JavaScript rules — kept off
      "no-unused-vars": "off",
      "no-undef": "off",
      "no-debugger": "off",
      "no-irregular-whitespace": "off",
      "no-case-declarations": "off",
      "no-fallthrough": "off",
      "no-mixed-spaces-and-tabs": "off",
      "no-redeclare": "off",
      "no-useless-escape": "off",
    },
  },
];

export default eslintConfig;
