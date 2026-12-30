# Nithish Ch — AI Engineer Portfolio

[Live portfolio](https://nithish-portfolio-snowy.vercel.app/) · [Study blogs](https://nithish-portfolio-snowy.vercel.app/blog/) · [Resume (PDF)](https://nithish-portfolio-snowy.vercel.app/Nithish-Resume.pdf) · [GitHub profile](https://github.com/nithishnaidu918)

This portfolio presents my work as a final-year B.Tech Artificial Intelligence and Machine Learning student (2027 batch). I focus on building AI systems and making their behavior testable through reproducible examples, evidence, and documented limitations.

## Selected projects

| Project | Engineering focus | Documented evidence |
| --- | --- | --- |
| [LLM-with-RAG](https://github.com/nithishnaidu918/LLM-with-RAG) | Decoder-only PyTorch Transformer, BM25-ranked document retrieval, citation validation, and CLIP vision | 27/27 API regression tests passed; evidence ranked first for 8/8 answerable development fixtures after retrieval improvements. |
| [Self-Improving Multi-Agent Intelligence System](https://github.com/nithishnaidu918/Self-Improving-Multi-Agent-Intelligence-System) | Agent planning, critique, repair, persistent memory, LangGraph, MCP and A2A | 19 automated tests passed; three simulated paired cases passed on the first attempt with retrieved repair actions. |
| [ConnectVee](https://github.com/nithishnaidu918/ConnectVee) | WebRTC meetings, browser-side ASL recognition, speech transcription, AI assistance and collaborative tools | Prototype architecture and individual services are documented; no production-scale accuracy or throughput benchmark is claimed. |

The results above are from the project repositories' documented December 2026 evaluations, not new benchmarks for the portfolio itself. Follow the project links for reproducibility instructions, datasets and limitations.

## Study blogs

The portfolio includes 11 topic areas with 62 chapters, organized in a learning sequence. Topics include Python, SQL, machine learning, deep learning, LLMs, RAG, MCP, Hugging Face agents, Berkeley advanced/agentic AI and Stanford self-improving agents.

## Run locally

This is a static portfolio built with Astro. It does not require an AI API key.

Every page features a full-viewport, spatial neuron network with organic branching dendrites, illuminated axons, travelling signal pulses and firing cell bodies. The live animation uses Canvas 2D to project world-space 3D geometry, so it does not depend on WebGL. Pointer movement changes the perspective without spinning the scene. An independently animated, looping WebP of the same network is available even when JavaScript or Canvas cannot run. Reduced-motion mode uses a steady camera and a stationary frame (or the still image when the renderer is unavailable). The six project illustrations are independently rendered 3D scenes.

The production build uses the checked-in assets; it does not require Python or any additional graphics packages. To regenerate the artwork locally (optional, with Python, NumPy, Pillow and Node.js installed):

```bash
python tools/render_neural_preview.py
python tools/render_project_art.py
```

Requirements: Node.js 22.12 or later and npm.

```bash
npm ci
npm run dev
```

Open the local URL printed by Astro (normally http://localhost:4321).

To create and preview the production build:

```bash
npm run build
npm run preview
```

## Repository structure

- `src/pages/index.astro` — recruiter-facing homepage, selected projects and contact links
- `src/pages/blog/index.astro` — study-course catalogue
- `src/data/study-courses.json` — course order and lesson IDs
- `src/layouts/Site.astro` — shared navigation, footer and page metadata
- `src/styles/site.css` — accessible, responsive site styling
- `src/scripts/neural-geometry.ts` and `src/scripts/neural-scene.ts` - spatial neuron geometry and Canvas 2D animation renderer
- `tools/render_neural_preview.py` and `tools/render_project_art.py` - reproducible illustration rendering scripts
- `public/Nithish-Resume.pdf` — resume linked from the portfolio

The production site is hosted at the Vercel URL linked above. For role and project details, see my [GitHub profile](https://github.com/nithishnaidu918) or [LinkedIn](https://www.linkedin.com/in/nithish-naidu-81136735b).
