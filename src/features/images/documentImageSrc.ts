import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import { resolveMarkdownImageSrc } from "../markdown/imageSrc";
import type { DocumentImages } from "./documentFolder";

export function documentImageRequest(src: string | undefined, doc?: DocumentImages) {
  const base = doc?.folder || doc?.sourceDir;
  if (!src || !base || !doc || /^(?:[a-z][a-z0-9+.-]*:|[/\\#])/i.test(src)) return;
  let relative: string;
  try {
    relative = decodeURIComponent(src.split(/[?#]/, 1)[0])
      .replace(/\\/g, "/")
      .replace(/^(?:\.\/)+/, "");
  } catch {
    return;
  }
  if (
    !relative ||
    /^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(relative) ||
    relative.startsWith("images/" + doc.id + "/")
  )
    return;
  return { base, relative, directFolder: !!doc.folder };
}

export async function loadDocumentImage(
  request: NonNullable<ReturnType<typeof documentImageRequest>>,
  libraryDir?: string,
) {
  try {
    const path = await invoke<string>("images_resolve_document", request);
    return convertFileSrc(path);
  } catch (error) {
    if (
      libraryDir &&
      request.relative.startsWith("images/") &&
      !request.relative.split("/").includes("..")
    ) {
      return resolveMarkdownImageSrc(request.relative, libraryDir, convertFileSrc);
    }
    throw error;
  }
}

export async function exportImageSrc(src: string, libraryDir?: string, doc?: DocumentImages) {
  const request = documentImageRequest(src, doc);
  return request
    ? loadDocumentImage(request, libraryDir)
    : resolveMarkdownImageSrc(src, libraryDir, convertFileSrc);
}
