import test from 'node:test';
import {TITLE, tryGone} from './gone.mjs';

test(`${TITLE} (nửa sau)`, () => tryGone(1));
