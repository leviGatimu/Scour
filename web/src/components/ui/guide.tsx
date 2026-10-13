/* eslint-disable @next/next/no-img-element -- small local SVG; next/image adds nothing here. */

/** Skoo, the Scour guide. Decorative: status text must never depend on it (MASTER.md). */
export function GuideMark({
  size = 96,
  tile = false,
  className = '',
}: {
  size?: number;
  tile?: boolean;
  className?: string;
}) {
  if (!tile) {
    return (
      <img
        src="/brand/scour-guide.svg"
        alt=""
        width={size}
        height={size}
        className={`object-contain ${className}`}
      />
    );
  }
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-[28%] bg-teal ${className}`}
      style={{ width: size, height: size }}
    >
      <img
        src="/brand/scour-guide.svg"
        alt=""
        width={Math.round(size * 0.86)}
        height={Math.round(size * 0.86)}
        className="object-contain"
      />
    </span>
  );
}
