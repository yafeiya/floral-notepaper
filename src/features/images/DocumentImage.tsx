import { useEffect, useState, type ImgHTMLAttributes } from "react";
import { loadDocumentImage, type documentImageRequest } from "./documentImageSrc";

export function DocumentImage({
  request,
  libraryDir,
  ...props
}: ImgHTMLAttributes<HTMLImageElement> & {
  libraryDir?: string;
  request: NonNullable<ReturnType<typeof documentImageRequest>>;
}) {
  const { base, relative, directFolder } = request;
  const [result, setResult] = useState<{ src?: string; failed?: boolean }>();
  useEffect(() => {
    let active = true;
    loadDocumentImage({ base, relative, directFolder }, libraryDir).then(
      (src) => {
        if (active) setResult({ src });
      },
      () => {
        if (active) setResult({ failed: true });
      },
    );
    return () => {
      active = false;
    };
  }, [base, relative, directFolder, libraryDir]);
  return (
    <img
      {...props}
      src={result?.src}
      data-document-image={relative}
      data-image-pending={result ? undefined : ""}
      data-image-missing={result?.failed ? "" : undefined}
      title={result?.failed ? relative : props.title}
    />
  );
}
