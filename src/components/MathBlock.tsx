import katex from "katex";
import "katex/dist/katex.min.css";
import { useMemo } from "react";

export function MathBlock({ tex, inline = false }: { tex: string; inline?: boolean }) {
  const html = useMemo(() => katex.renderToString(tex, { displayMode: !inline, throwOnError: false }), [tex, inline]);
  return inline ? <span dangerouslySetInnerHTML={{ __html: html }} /> : <div className="math" dangerouslySetInnerHTML={{ __html: html }} />;
}

export function ShowMath({ children }: { children: React.ReactNode }) {
  return (
    <details className="show-math">
      <summary>Show the math</summary>
      <div className="show-math-body">{children}</div>
    </details>
  );
}
