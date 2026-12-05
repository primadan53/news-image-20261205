import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

// Menyalin entry.png (di folder yang sama dengan program ini)
// ke /output/entry.png, lalu memastikan salinannya sama persis.

function fail(message: string): never {
  throw new Error(message);
}

function main(): void {
  const scriptPath = process.argv[1];
  const programDir = scriptPath ? dirname(resolve(scriptPath)) : process.cwd();
  const inputPath = join(programDir, "entry.png");
  const outputDir = "/output";
  const outputPath = join(outputDir, "entry.png");

  if (!existsSync(inputPath)) {
    fail(`file input tidak ditemukan: ${inputPath}`);
  }

  let inputSize: number;
  try {
    inputSize = statSync(inputPath).size;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    fail(`tidak bisa membaca file input ${inputPath}: ${detail}`);
  }

  const pngSignature = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);
  const header = readFileSync(inputPath).subarray(0, 8);
  if (!header.equals(pngSignature)) {
    fail(`file input bukan PNG yang valid: ${inputPath}`);
  }

  try {
    mkdirSync(outputDir, { recursive: true });
    copyFileSync(inputPath, outputPath);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    fail(`tidak bisa menyalin ke ${outputPath}: ${detail}`);
  }

  if (!existsSync(outputPath)) {
    fail(`file output tidak ada setelah disalin: ${outputPath}`);
  }

  const outputSize = statSync(outputPath).size;
  if (outputSize !== inputSize) {
    fail(
      `ukuran output (${outputSize} byte) tidak sama dengan input (${inputSize} byte)`
    );
  }

  console.log(`Disalin ${inputSize} byte: ${inputPath} -> ${outputPath}`);
}

try {
  main();
} catch (error) {
  const detail = error instanceof Error ? error.message : String(error);
  console.error(`Gagal: ${detail}`);
  process.exit(1);
}
