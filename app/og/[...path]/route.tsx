import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { locales } from "@/lib/locales";
import { imagePath, imageSize, pageTexts } from "@/lib/open-graph";
import { loadPosts } from "@/lib/posts";

// Written once at build time, like the pages. Any other address is a 404.
export const dynamic = "force-static";
export const dynamicParams = false;

/** One image for each page of each language, except posts that have a cover. */
function ogImages() {
  const pages = locales.flatMap((locale) =>
    Object.entries(pageTexts(locale)).map(([pathname, texts]) => ({
      path: imagePath(locale, pathname as `/${string}`),
      ...texts,
    })),
  );
  const posts = loadPosts()
    .filter(({ cover }) => !cover)
    .map(({ locale, slug, title, description }) => ({
      path: imagePath(locale, `/blog/${slug}`),
      title,
      description,
    }));
  return [...pages, ...posts];
}

export function generateStaticParams() {
  // Without the empty text before the first "/", and "og".
  return ogImages().map(({ path }) => ({ path: path.split("/").slice(2) }));
}

// The site's font. The file next/font downloads is WOFF2, which ImageResponse can't read.
const font = readFileSync(
  join(
    process.cwd(),
    "node_modules/@expo-google-fonts/mona-sans/500Medium/MonaSans_500Medium.ttf",
  ),
);

// The light colors of PRD §5.2: an image can't follow the reader's theme.
const colors = { bg: "#ffffff", border: "#e5e5e5", text: "#0a0a0a", muted: "#525252" };

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const path = `/og/${(await params).path.join("/")}`;
  const image = ogImages().find((item) => item.path === path);
  if (!image) return new Response(null, { status: 404 });

  const guide = `2px dashed ${colors.border}`;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        padding: "0 72px",
        backgroundColor: colors.bg,
        color: colors.text,
        fontFamily: "Mona Sans",
        fontWeight: 500,
      }}
    >
      {/* The page's column, between its two dashed guides. */}
      <div
        style={{
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 64px",
          borderLeft: guide,
          borderRight: guide,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "block",
              lineClamp: 3,
              fontSize: 72,
              lineHeight: 1.1,
              letterSpacing: "-0.02em",
              wordBreak: "break-word",
            }}
          >
            {image.title}
          </div>
          <div
            style={{
              display: "block",
              lineClamp: 3,
              marginTop: 28,
              fontSize: 32,
              lineHeight: 1.4,
              color: colors.muted,
            }}
          >
            {image.description}
          </div>
        </div>
        <div style={{ fontSize: 28, color: colors.muted }}>henriques.tech</div>
      </div>
    </div>,
    {
      ...imageSize,
      fonts: [{ name: "Mona Sans", data: font, weight: 500, style: "normal" }],
    },
  );
}
