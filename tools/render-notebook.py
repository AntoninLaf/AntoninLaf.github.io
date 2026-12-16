"""Render a notebook under code/ as a web page anyone can read without installing anything.

    python3 tools/render-notebook.py code/bank-calls/bank-calls-ranking.ipynb "Who should the bank call first?" bankcalls

Needs `pip install nbconvert`. Writes index.html beside the notebook, with a bar at the top that
links back to the portfolio, to the project page and to the notebook file on GitHub.
"""
import re
import subprocess
import sys
from pathlib import Path

REPO = "https://github.com/AntoninLaf/AntoninLaf.github.io"

def main(notebook, title, slug):
    nb = Path(notebook)
    out = nb.with_name("index.html")
    subprocess.run(["jupyter", "nbconvert", "--to", "html", "--template", "lab", str(nb), "--output", out.name], check=True)
    html = out.read_text(encoding="utf-8")

    html = re.sub(r"<title>.*?</title>", f"<title>{title}, the notebook · Antonin Laferrière-Mailfait</title>", html, count=1, flags=re.S)
    head = f"""
<meta name="description" content="{title} The full notebook, with code, outputs and charts.">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<style>
  .nb-bar {{ position: sticky; top: 0; z-index: 10; display: flex; flex-wrap: wrap; gap: 6px 22px; align-items: baseline;
            padding: 10px 20px; background: #ece8de; border-bottom: 1.5px solid #1f2436;
            font: 15px/1.4 Georgia, "Times New Roman", serif; color: #1f2436; }}
  .nb-bar strong {{ font-weight: 600; margin-right: auto; }}
  .nb-bar a {{ color: #1f2436; text-decoration: none; border-bottom: 1px solid #66635a; }}
  .nb-bar a:hover, .nb-bar a:focus-visible {{ color: #9e2a2b; border-color: #9e2a2b; }}
  h1, h2, h3, h4 {{ scroll-margin-top: 64px; }}
  @media print {{ .nb-bar {{ display: none; }} }}
</style>
"""
    html = html.replace("</head>", head + "</head>", 1)
    bar = f"""
<nav class="nb-bar" aria-label="About this notebook">
  <strong>{title}</strong>
  <a href="/#/p/{slug}">The project page</a>
  <a href="{REPO}/blob/main/{nb.as_posix()}">Notebook file on GitHub</a>
  <a href="/#/code">All my code</a>
  <a href="/">Antonin Laferrière-Mailfait</a>
</nav>
"""
    html, n = re.subn(r"(<body[^>]*>)", lambda m: m.group(1) + bar, html, count=1)
    assert n == 1, "no <body> found"
    html = re.sub(r'<img(?![^>]*\balt=)', '<img alt="Chart produced by the cell above"', html)
    out.write_text(html, encoding="utf-8")
    print(f"wrote {out} ({out.stat().st_size // 1000} KB)")

if __name__ == "__main__":
    main(*sys.argv[1:4])
