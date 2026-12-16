# antoninlaf.github.io

My field notebook: the problems I've worked on, drawn and written by hand.
Live at [antoninlaf.github.io](https://antoninlaf.github.io).

## Looking for code?

The [Code page](https://antoninlaf.github.io/#/code) lists everything you can read, with the files to start from:

- **[code/bank-calls](code/bank-calls/)**: a PyTorch notebook that ranks a bank's marketing prospects and tests the network against simpler models (Python, pandas, scikit-learn). [Read it in the browser](https://antoninlaf.github.io/code/bank-calls/).
- **[GLRlight](https://github.com/AntoninLaf/glrlight)**: UK counterparty screening where rules decide and the model only explains (TypeScript, Next.js).
- **This site**: the rest of this repository. Start with [`chatbot/worker.js`](chatbot/worker.js), [`chatbot/DECISIONS.md`](chatbot/DECISIONS.md) and [`tools/check.mjs`](tools/check.mjs).

## How it's built

Plain HTML, CSS and JavaScript. No framework, no build step. GitHub Pages serves the folder as is.

```
index.html            the shell: top bar, sheet host, the ask panel, search and sharing metadata
404.html              a wrong address: /about or /p/<slug> typed without the "#" is sent to the right page
css/ink.css           the Ink & Paper design system (print styles at the end)
js/app.js             router (hash-based), language switch, page transitions, the ask panel
js/i18n.js            shared EN/FR strings
js/spiral.js          the opening: every project as a notebook page on a spiral binding, turned by scrolling
js/map.js             the same work drawn as a map (#/map); phones and small windows open here
js/pages.js           map home, about, code, story and project page renderers
js/about-data.js      the About page's content: facts, work cards, capability map, workflow, vocabulary, certificates
js/ask.js             the "Ask me anything" panel
js/ink.js             inking helpers: figures that draw themselves on scroll, hand-drawn tallies
projects/index.js     the project registry
projects/<slug>/      one folder per project: index.js (text EN/FR, links, map position, landmark drawing) and story.js (the world: sections, drawings, any interactive piece)
stories/index.js      the story registry and the road on the About page
stories/<slug>.js     one file per About story: text (EN/FR), numbers, a hand-drawn diagram
code/<name>/          code samples: the notebook, its README, and a rendered page
knowledge.md          the assistant's notes: the only thing it answers from
chatbot/              the assistant's Cloudflare Worker and the decisions behind it
tools/check.mjs       the content check that runs before every deploy
tools/render-notebook.py  turns a notebook under code/ into a page readable in the browser
tools/og-card.html    the source of the social preview card
```

## Adding a project

1. Copy any folder under `projects/` to `projects/<slug>/`.
2. Fill in `text` (EN and FR), `links`, `kind` (the line above the title on the spiral, EN and FR), `tags` (`ai`, `product`, `marketing`, `analytics`: the spiral's filters), `map` (where it sits on the 1200×690 map; `noteSide` is `right`, `left` or `above`, for the hover note) and `landmark` (a small ink drawing, ground line at y=0).
3. Add one import line and one entry in `projects/index.js`.
4. Add what the assistant should know about it to `knowledge.md`.
5. Optional: a `story.js` exporting `render(project, lang, t)` for the full world, and `mount(root, lang)` for anything interactive. Without it, the project gets a simple page from its `lede`.

The spiral, its filters and counter, the map, the route and the navigation update on their own. An About case joins the spiral too once its file has a `landmark`, `org`, `spot`, `kind` and `tags` (see `stories/stekar.js`).

## Adding a story

Copy any file under `stories/`, fill in the text, the tallies and the diagram, and add it to `stories/index.js`. The About index, the page numbers and the next-story links update on their own.

## Running locally

Any static server works, for example `python3 -m http.server 8123`, then open `http://localhost:8123` (the assistant only answers on that port locally).

## Checking before it goes live

`node tools/check.mjs` (Node 22 or later) verifies that every shared string exists in both languages, every project and story has the fields the pages rely on, every internal link points at a page that exists, and the assistant's notes mention every project. The deploy workflow runs it first; if it fails, nothing is published.

## Accessibility and print

Every page is reachable by keyboard (arrow keys turn the spiral, `?` opens the assistant, Escape closes it), text meets WCAG AA contrast on the paper, and any page prints or saves to PDF with its drawings finished and its folded notes open.

## The social preview card

`assets/og.png` is rendered from `tools/og-card.html` (open it from the site root, e.g. `http://localhost:8123/tools/og-card.html`, and screenshot at 1200×630). It reuses the project landmarks, so it changes when the map does.
