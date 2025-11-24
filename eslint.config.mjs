import eslint from '@eslint/js';
import tseslint from '@typescript-eslint/eslint-plugin';
import tsparser from '@typescript-eslint/parser';
import prettier from 'eslint-plugin-prettier';
import prettierConfig from 'eslint-config-prettier';

export default [
  eslint.configs.recommended,
  {
    files: ['**/*.ts'],
    languageOptions: {
      parser: tsparser,
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        project: './tsconfig.json',
      },
      globals: {
        console: 'readonly',
        process: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        module: 'readonly',
        require: 'readonly',
        exports: 'readonly',
        Buffer: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        setInterval: 'readonly',
        clearInterval: 'readonly',
      },
    },
    plugins: {
      '@typescript-eslint': tseslint,
      prettier: prettier,
    },
    rules: {
      ...tseslint.configs.recommended.rules,
      ...prettierConfig.rules,

      // Prettier integration
      'prettier/prettier': 'error',

      // TypeScript specific
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
        },
      ],
      '@typescript-eslint/no-non-null-assertion': 'warn',

      // Naming conventions
      '@typescript-eslint/naming-convention': [
        'error',

        // ──────────────────────────────────────────────────────────────
        // 1. General PascalCase for types, classes, enums, etc.
        // ──────────────────────────────────────────────────────────────
        {
          selector: ['class', 'interface', 'typeAlias', 'enum', 'typeParameter'],
          format: ['PascalCase'],
          leadingUnderscore: 'forbid',
          trailingUnderscore: 'forbid',
        },

        // ──────────────────────────────────────────────────────────────
        // 2. Block I-prefix and "Interface" suffix on interfaces
        // ──────────────────────────────────────────────────────────────
        {
          selector: 'interface',
          format: ['PascalCase'],
          custom: {
            regex: '^(I[^a-z]|.*Interface$)',
            match: false,
          },
        },

        // ──────────────────────────────────────────────────────────────
        // 3. Specific suffixes we DO want (DTO, Service, Controller, etc.)
        // ──────────────────────────────────────────────────────────────
        {
          selector: 'class',
          filter: {
            regex: 'Dto$',
            match: true,
          },
          format: ['PascalCase'],
        },
        {
          selector: 'class',
          filter: {
            regex: '(Service|Controller|Repository|Mapper|Guard|Interceptor|Filter|Provider)$',
            match: true,
          },
          format: ['PascalCase'],
        },

        // ──────────────────────────────────────────────────────────────
        // 4. Variables & functions → camelCase (const allowed UPPER too)
        // ──────────────────────────────────────────────────────────────
        {
          selector: ['variable', 'function', 'parameter'],
          format: ['camelCase', 'PascalCase'],
          leadingUnderscore: 'allow',
        },

        // Allow UPPER_CASE only for const variables (classic constants)
        {
          selector: 'variable',
          modifiers: ['const'],
          format: ['camelCase', 'UPPER_CASE'],
          leadingUnderscore: 'allow',
        },

        // Exported const variables (config objects, etc.) → usually camelCase
        {
          selector: 'variable',
          modifiers: ['const', 'exported'],
          format: ['camelCase', 'UPPER_CASE'],
        },

        // ──────────────────────────────────────────────────────────────
        // 5. Enum members → PascalCase (UserRole.Admin)
        // ──────────────────────────────────────────────────────────────
        {
          selector: 'enumMember',
          format: ['PascalCase'],
        },

        // ──────────────────────────────────────────────────────────────
        // 6. Properties & methods → camelCase
        // ──────────────────────────────────────────────────────────────
        {
          selector: [
            'objectLiteralProperty',
            'classProperty',
            'classMethod',
            'objectLiteralMethod',
            'parameterProperty',
          ],
          format: ['camelCase', 'UPPER_CASE'],
          leadingUnderscore: 'allow',
        },

        // ──────────────────────────────────────────────────────────────
        // 7. Private fields with leading underscore
        // ──────────────────────────────────────────────────────────────
        {
          selector: 'classProperty',
          modifiers: ['private'],
          format: ['camelCase'],
          leadingUnderscore: 'require',
        },
      ],

      // General code quality
      'no-console': 'warn',
      'no-debugger': 'error',
      'prefer-const': 'error',
      'no-var': 'error',
    },
  },
  {
    files: ['**/*.test.ts', '**/*.spec.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      'no-console': 'off',
    },
  },
  {
    ignores: ['dist/', 'node_modules/', 'coverage/', '*.config.js', '*.config.mjs'],
  },
];
