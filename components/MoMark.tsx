import data from "@/lib/mo-mark-path.json";

/**
 * Brand `墨` glyph as a hardcoded SVG path.
 *
 * Pre-rendered from MaShanZheng-Regular.ttf via
 * `scripts/extract-mo-path.mjs`. Because the path data is baked into
 * the bundle, the glyph renders identically the moment the component
 * mounts — no font-loading race, no FOUT, no fallback flicker. User
 * caught the issue: "刚进网站时显示的还是最原始的字体，而不是我们
 *选中的那种字体". Inline SVG path is the only way to fully avoid it.
 *
 * Use this anywhere the brand 墨 must look correct from the first
 * frame: splash, login, redirecting overlay, account chip.
 */
export default function MoMark({
  size = 64,
  color = "#2a2942",
  className,
  style,
}: {
  size?: number;
  color?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      role="img"
      aria-label="墨"
      width={size}
      height={size}
      viewBox={data.viewBox}
      className={className}
      style={style}
    >
      <path d={data.path} fill={color} />
    </svg>
  );
}
