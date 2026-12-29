import { configs, plugins } from "eslint-config-airbnb-extended";
import prettier from "eslint-config-prettier/flat";

export default [
    { ignores: ["dist", "coverage", "eslint.config.js"] },

    plugins.stylistic,
    plugins.importX,
    plugins.node,
    plugins.typescriptEslint,

    ...configs.base.recommended,
    ...configs.node.recommended,
    ...configs.base.typescript,

    prettier,

    {
        files: ["**/*.ts"],
        rules: {
            "import-x/extensions": "off",
            "import-x/no-useless-path-segments": "off",
            "import-x/no-rename-default": "off",
            "import-x/prefer-default-export": "off",
            "no-console": "off",
            "no-restricted-syntax": "off",
        },
    },
    {
        files: ["src/tests/**/*.ts"],
        rules: {
            "import-x/no-extraneous-dependencies": "off",
        },
    },
];
