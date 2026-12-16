"use client";

import { User } from "lucide-react";

interface UserAvatarProps {
  src?: string;
  alt: string;
  sizeClass?: string;
  iconClass?: string;
  roundedClass?: string;
}

export default function UserAvatar({
  src,
  alt,
  sizeClass = "h-8 w-8",
  iconClass = "h-4 w-4",
  roundedClass = "rounded-full",
}: UserAvatarProps) {
  if (src) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={src}
        alt={alt}
        className={`${sizeClass} ${roundedClass} shrink-0 border border-white/15 object-cover`}
      />
    );
  }

  return (
    <span
      aria-label={alt}
      className={`${sizeClass} ${roundedClass} flex shrink-0 items-center justify-center border border-white/15 bg-zinc-800 text-zinc-400`}
    >
      <User className={iconClass} aria-hidden="true" />
    </span>
  );
}
