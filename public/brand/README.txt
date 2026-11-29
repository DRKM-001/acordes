ACORDES.IO — CONCEPT 02 / MODERN SERIF
WEB ASSET KIT v1.0

Artwork: based on approved Concept 02 from the concept board. The lettermark was redrawn using cubic vector paths; the wordmark was traced from the raster concept board, not original font outlines. This is a close reconstruction, not an exact typeface match. All SVG artwork is outlined (no external font dependency). Neutral colors selected for this round: charcoal #171717, ivory #F7F1E5. The subtle raster shading was removed for flat, scalable web artwork.

FOLDERS
svg/        Header lockups, wordmarks, standalone lettermarks and rounded-square icons, light and dark background variants.
png/        Transparent raster versions at web-friendly sizes.
favicon/    Adaptive SVG, legacy PNGs, ICO, and Apple touch icon.
pwa/        Standard and maskable install icons in 192 and 512 px sizes; square opaque backgrounds to accommodate OS masking.
social/     Open Graph preview images (1200 x 630 px) in light/dark colors, plus SVG masters.
preview.png Visual overview rendered from actual exports.
site.webmanifest Example manifest; adjust app behavior and paths to your deployment.

USAGE
Copy this kit into public/brand/ (or equivalent static directory). Light and dark filenames refer to the background they are intended to be used on. Use SVG as the default for website headers. Keep the icon square and use the supplied standalone mark for other applications. Do not stretch the artwork.

Example head tags:
<link rel="icon" type="image/svg+xml" href="/brand/favicon/favicon.svg">
<link rel="icon" type="image/x-icon" href="/brand/favicon/favicon.ico">
<link rel="apple-touch-icon" sizes="180x180" href="/brand/favicon/apple-touch-icon.png">
<link rel="manifest" href="/brand/site.webmanifest">
<meta property="og:image" content="https://acordes.io/brand/social/og-dark.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://acordes.io/brand/social/og-dark.png">

Example responsive header logo (for sites following system theme):
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="/brand/svg/logo-horizontal-dark.svg">
  <img src="/brand/svg/logo-horizontal-light.svg" alt="acordes.io" width="160">
</picture>
If your website uses a manual theme toggle, select the SVG via the website's actual theme instead of prefers-color-scheme.

This kit has not been tested in the live website or reviewed for trademark clearance. Verify all paths and app manifest settings before deployment.
