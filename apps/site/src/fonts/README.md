# Website heading font

These subsets come from [Shippori Mincho](https://github.com/google/fonts/tree/d0b2d1307ad5d6b579d627a6e5abd25952484b96/ofl/shipporimincho) under the [SIL Open Font License 1.1](OFL.txt). The website serves them. The `utsuri` package does not.

| File | Content | Loading |
| --- | --- | --- |
| `shippori-mincho-latin-700.woff2` | Latin headings | Embedded in the stylesheet |
| `shippori-mincho-han-700.woff2` | Chinese headings in the catalog | Requested by pages that use them |
| `shippori-mincho-signature-600.woff2` | うつり in the header | Embedded in the stylesheet |

The Latin subset is embedded because a separate file can arrive after the first paint. A fallback adjusted to the same average width still differs by up to 2.6% for a given heading. In one test this was enough to turn a home page title from four lines into three at 1280px and move the buttons by 60px. Embedding adds about 15 KB to the compressed stylesheet, which browsers cache across pages. An inline script in `../layouts/Layout.astro` keeps the page hidden until the browser has decoded the font. No download is involved. A decoding error shows the page at once. After 500 ms the page appears with system fonts and keeps them until the next navigation, so a late font cannot move visible text. Without JavaScript the page is never hidden.

When a heading needs a new Chinese or Japanese character, rebuild the Han subset and update its `unicode-range` in `../styles/fonts.css`. `bun run site:verify` reports a missing character.

```sh
uvx --from 'fonttools[woff]==4.60.1' pyftsubset ShipporiMincho-Bold.ttf \
  --text='<every heading character>' --flavor=woff2 \
  --layout-features='kern,liga,palt,locl,ccmp,mark' --name-IDs=0,1,2,3,4,5,6,13,14 \
  --output-file=shippori-mincho-han-700.woff2
```
