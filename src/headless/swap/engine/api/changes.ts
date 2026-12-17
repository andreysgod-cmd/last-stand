// The dedicated fight has no renderer to drain the engine's change sets.
import type * as Real from '../../../../engine/api/changes.ts';

const EMPTY: ReadonlySet<object> = new Set();

/** Keep no rendering notifications in the fight worker. */
export const noteChanged: typeof Real.noteChanged = () => undefined;
/** Keep no glow notifications in the fight worker. */
export const noteGlow: typeof Real.noteGlow = () => undefined;
/** The headless fight never queues rendering notifications. */
export const takeChanged: typeof Real.takeChanged = () => EMPTY;
/** The headless fight never queues glow notifications. */
export const takeGlows: typeof Real.takeGlows = () => EMPTY;
