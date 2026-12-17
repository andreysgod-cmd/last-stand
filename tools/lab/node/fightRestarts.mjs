// Measure memory after several battles in one dedicated fight process.
import { execFile } from 'node:child_process';
import { setTimeout as pause } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { buildFight, FIGHT_BUNDLE } from './fightRooms.mjs';

const MIB = 1024 ** 2;
const RUNS = 8;
// Compare two Crypt builds after both battlegrounds have already loaded once.
const BASE_RUN = 1;
const BUFFER_GROWTH_LIMIT = 40 * MIB;
const runFile = promisify(execFile);

async function collectRestarts() {
  const { openFight } = await import(pathToFileURL(FIGHT_BUNDLE).href);
  const readings = [];
  for (let index = 0; index < RUNS; index++) {
    const biome = index % 2 ? 'crypt' : 'forest';
    openFight(biome, 1, [[0, 0]]);
    await pause(20);
    globalThis.gc();
    await pause(50);
    globalThis.gc();
    const { heapUsed, arrayBuffers } = process.memoryUsage();
    readings.push({ biome, heapUsed, arrayBuffers });
  }
  return readings;
}

const mib = (bytes) => (bytes / MIB).toFixed(1);

/** Checks retained buffers across eight starts in one process, with the browser out of the measurement. */
export async function measureRestarts() {
  await buildFight();
  const script = fileURLToPath(import.meta.url);
  const { stdout } = await runFile(process.execPath, ['--expose-gc', script], { timeout: 60_000 });
  const readings = JSON.parse(stdout);
  const growth = readings.at(-1).arrayBuffers - readings[BASE_RUN].arrayBuffers;
  return {
    lines: [
      ...readings.map(({ biome, heapUsed, arrayBuffers }, index) =>
        `run ${index + 1} ${biome}: ${mib(heapUsed)} MiB heap, ${mib(arrayBuffers)} MiB buffers`),
      `buffers, run 2 to run 8: +${mib(growth)} MiB (limit ${mib(BUFFER_GROWTH_LIMIT)} MiB)`,
    ],
    problems: growth > BUFFER_GROWTH_LIMIT ? ['too many buffers retained across battleground restarts'] : [],
  };
}

if (import.meta.main) console.log(JSON.stringify(await collectRestarts()));
