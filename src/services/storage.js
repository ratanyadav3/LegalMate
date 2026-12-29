import { copyFile, mkdir, rm } from "node:fs/promises";
import path from "node:path";

const root = path.resolve("uploads");

export async function saveFile(sourcePath, key) {
  const target = path.join(root, key);
  await mkdir(path.dirname(target), { recursive: true });
  await copyFile(sourcePath, target);
}

export const removeFile = (key) => rm(path.join(root, key), { force: true });

export const filePathFor = (key) => path.join(root, key);
