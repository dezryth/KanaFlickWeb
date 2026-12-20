import Link from "next/link";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  href?: string | null;
  tone?: "ink" | "cream";
  withJapanese?: boolean;
}

const markSizes = {
  sm: "size-8 rounded-[10px] text-[1.15rem]",
  md: "size-10 rounded-xl text-[1.45rem]",
  lg: "size-12 rounded-[14px] text-[1.75rem]",
};

const wordSizes = {
  sm: "text-[1.15rem]",
  md: "text-[1.42rem]",
  lg: "text-[1.7rem]",
};

/** Brand lockup: the vermilion あ tile with its little rising sun + wordmark. */
export function Logo({ size = "md", href = "/", tone = "ink", withJapanese = false }: LogoProps) {
  const inner = (
    <>
      <span
        className={`relative grid shrink-0 place-items-center border-2 border-ink bg-flame font-jp font-black leading-none text-cream shadow-[2px_2px_0_0_#17203a] ${markSizes[size]}`}
        aria-hidden="true"
      >
        あ
        <span className="absolute right-[13%] top-[12%] size-[18%] rounded-full border border-ink/40 bg-gold" />
      </span>
      <span className={`flex items-baseline gap-2 font-display font-extrabold tracking-[-0.045em] ${wordSizes[size]} ${tone === "cream" ? "text-cream" : "text-ink"}`}>
        KanaFlick
        {withJapanese ? <span className="hidden font-jp text-[0.65rem] font-bold tracking-[0.12em] opacity-60 sm:inline">かなフリック</span> : null}
      </span>
    </>
  );

  if (!href) {
    return <span className="inline-flex items-center gap-2.5">{inner}</span>;
  }

  return (
    <Link href={href} className="inline-flex items-center gap-2.5 rounded-xl" aria-label="KanaFlick home">
      {inner}
    </Link>
  );
}
