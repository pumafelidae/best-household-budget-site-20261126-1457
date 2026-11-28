// Hearth boot: load the stored household (or seed the November demo data on
// first visit), wire the shell controls, and render the route from the hash.

import { loadState, saveState, seedState } from './data.js';
import { route, bindShell } from './views.js';

const state = loadState() || seedState();
if (!loadState()) saveState(state);

bindShell(state);
route(state);
