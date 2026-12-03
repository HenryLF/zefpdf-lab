# {{name}}

A multi-document [zefpdf-lab](https://github.com/HenryLF/zefpdf-lab) project.

```
assets/        images, fonts...     import { logo } from "@assets"   (or "@assets/logo.svg")
styles/        shared css           import "@styles/base.css"
components/    shared components    import { Header } from "@components/Header"
src/<doc>/     one folder per document, entry index.tsx (folders can nest)
```

```bash
bun run build:all   # src/a/b/c/index.tsx -> pdf/a/b/a_b_c.pdf, for every doc
bun run dev         # preview the document set in zefpdf-lab.config.ts
bun run build       # build that document only
bun run assets      # regenerate assets/index.tsx after adding or renaming images
```

`assets/index.tsx` exports every image under `assets/` by a camelCase name
from its path: `icons/arrow-left.svg` -> `iconsArrowLeft`.

To work on another document, change `target` in `zefpdf-lab.config.ts`
(e.g. `"src/reports/q1"`), or pass the entry: `zefpdf-lab dev src/<doc>/index.tsx`.
Pdfs land in `pdf/` (the config's `output`), mirroring `src/`.
