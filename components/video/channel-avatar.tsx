"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "cn";
import { UserIcon } from "@/components/icons";

export function ChannelAvatar({ src, className }: { src?: string; className?: string }) {
  const [failedSrc, setFailedSrc] = useState<string>();
  const shape = cn("size-9 shrink-0 rounded-full bg-hover", className);

  return src && src !== failedSrc ? (
    <Image
      src={src}
      alt=""
      width={160}
      height={160}
      unoptimized
      // Google's avatar server answers 429 to many requests that carry a referrer.
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className={shape}
    />
  ) : (
    <span className={cn("grid place-items-center text-muted-foreground", shape)}>
      <UserIcon className="size-3/5" />
    </span>
  );
}
