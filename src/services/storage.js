import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";

const root = path.resolve("uploads");

export async function saveFile(sourcePath, key) {
  const target = path.join(root, key);
  await mkdir(path.dirname(target), { recursive: true });
  await copyFile(sourcePath, target);
}
