import { useRef, useState, type DragEvent, type ReactNode } from "react";
import { cn } from "../../lib/cn";

export interface DropzoneRenderProps {
  openPicker: () => void;
  dragging: boolean;
}

export function Dropzone({
  onFiles,
  multiple = false,
  disabled = false,
  clickable = true,
  className,
  children,
  ariaLabel = "Add pictures",
}: {
  onFiles: (files: File[]) => void;
  multiple?: boolean;
  disabled?: boolean;
  /** Whether clicking anywhere in the zone opens the file picker. */
  clickable?: boolean;
  className?: string | ((state: DropzoneRenderProps) => string);
  children: (props: DropzoneRenderProps) => ReactNode;
  ariaLabel?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const depth = useRef(0);

  const openPicker = () => {
    if (!disabled) inputRef.current?.click();
  };

  const accept = (list: FileList | null | undefined) => {
    if (!list || disabled) return;
    const files = Array.from(list).filter((f) => f.type.startsWith("image/") || /\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(f.name));
    if (files.length) onFiles(multiple ? files : files.slice(0, 1));
  };

  const onDragEnter = (event: DragEvent<HTMLDivElement>) => {
    if (disabled) return;
    event.preventDefault();
    depth.current += 1;
    if (event.dataTransfer.types.includes("Files")) setDragging(true);
  };
  const onDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (disabled) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  };
  const onDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    depth.current = Math.max(0, depth.current - 1);
    if (depth.current === 0) setDragging(false);
  };
  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    depth.current = 0;
    setDragging(false);
    accept(event.dataTransfer.files);
  };

  return (
    <div
      role={clickable ? "button" : undefined}
      tabIndex={clickable ? 0 : undefined}
      aria-label={clickable ? ariaLabel : undefined}
      onClick={clickable ? openPicker : undefined}
      onKeyDown={
        clickable
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openPicker();
              }
            }
          : undefined
      }
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={cn(
        typeof className === "function" ? className({ openPicker, dragging }) : className,
        clickable && "cursor-pointer",
        disabled && "pointer-events-none opacity-50",
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple={multiple}
        className="hidden"
        onChange={(event) => {
          accept(event.target.files);
          event.target.value = "";
        }}
      />
      {children({ openPicker, dragging })}
    </div>
  );
}
