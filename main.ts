// News-image entry for the make.fun bounty news-image-20261205 (v2).
// The finished front page ships beside this file as entry.png; this
// program's only job is to place an exact copy of it at
// <output>/entry.png for the grader, and to refuse when the image
// breaks the competition's own limits (at most 1 MiB, at most
// 1024x1024 pixels, PNG or JPEG). No network, no rendering, no
// randomness: the same bytes go out on every run.
// Runs on Node 22 (TypeScript runs as-is). Local check:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const IMAGE_NAME = 'entry.png';
const MAX_BYTES = 1_048_576;
const MAX_SIDE = 1024;

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function die(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function pngSize(bytes: Buffer): { width: number; height: number } | null {
  if (bytes.length < 24) return null;
  for (let i = 0; i < PNG_MAGIC.length; i++) {
    if (bytes[i] !== PNG_MAGIC[i]) return null;
  }
  if (bytes.toString('ascii', 12, 16) !== 'IHDR') return null;
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

function jpegSize(bytes: Buffer): { width: number; height: number } | null {
  const u16 = (i: number): number => (bytes[i] << 8) | bytes[i + 1];
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  for (let pos = 2; pos + 9 < bytes.length; ) {
    if (bytes[pos] !== 0xff) return null;
    const code = bytes[pos + 1];
    if (code === 0xff) {
      pos += 1;
      continue;
    }
    if (code === 0x01 || (code >= 0xd0 && code <= 0xd8)) {
      pos += 2;
      continue;
    }
    if (code === 0xd9 || code === 0xda) return null;
    if (code >= 0xc0 && code <= 0xcf && code !== 0xc4 && code !== 0xc8 && code !== 0xcc) {
      return { width: u16(pos + 7), height: u16(pos + 5) };
    }
    pos += 2 + u16(pos + 2);
  }
  return null;
}

async function main(): Promise<void> {
  const here = dirname(fileURLToPath(import.meta.url));
  const sourcePath = join(here, IMAGE_NAME);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  const destPath = join(outDir, IMAGE_NAME);

  let source: Buffer;
  try {
    source = await readFile(sourcePath);
  } catch {
    die(`cannot read ${sourcePath}`);
  }

  if (source.length > MAX_BYTES) {
    die(`${IMAGE_NAME} is ${source.length} bytes (max ${MAX_BYTES})`);
  }
  const size = pngSize(source) ?? jpegSize(source);
  if (size === null) {
    die(`${IMAGE_NAME} is neither a readable PNG nor a JPEG`);
  }
  if (size.width > MAX_SIDE || size.height > MAX_SIDE) {
    die(`${IMAGE_NAME} is ${size.width}x${size.height} (max ${MAX_SIDE}x${MAX_SIDE})`);
  }

  try {
    await mkdir(outDir, { recursive: true });
    await writeFile(destPath, source);
  } catch {
    die(`cannot write ${destPath}`);
  }

  const written = await readFile(destPath);
  if (!written.equals(source)) {
    die(`copy differs from source (${written.length} bytes vs ${source.length})`);
  }
  console.log(`copied ${source.length} bytes (${size.width}x${size.height}) to ${destPath}`);
}

await main();
