/// <reference types="@testing-library/jest-dom/vitest" />
// Uses the global `expect` (vitest `globals: true`) rather than importing from 'vitest'.
// On Windows, a lower-case drive letter in the cwd can make the setup file load a
// second copy of vitest, so matchers registered on an imported `expect` would be lost.
import * as matchers from '@testing-library/jest-dom/matchers';

expect.extend(matchers);
