import { readFile } from "node:fs/promises";
import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

export async function extractPages(filePath, mimeType) {
  if (mimeType === "application/pdf") {
    const data = new Uint8Array(await readFile(filePath));
    const pdf = await getDocumentProxy(data);
    const { text } = await extractText(pdf, { mergePages: false });
    return text;
  }
  // DOCX has no fixed pages
  const { value } = await mammoth.extractRawText({ path: filePath });
  return [value];
}
