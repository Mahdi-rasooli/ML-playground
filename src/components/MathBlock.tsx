import katex from "katex";
import "katex/dist/katex.min.css";
import { useMemo } from "react";
import { useProgress } from "../store/progress";

export function MathBlock({ tex, inline = false }: { tex: string; inline?: boolean }) {
  const html = useMemo(() => katex.renderToString(tex, { displayMode: !inline, throwOnError: false }), [tex, inline]);
  return inline ? <span dangerouslySetInnerHTML={{ __html: html }} /> : <div className="math" dangerouslySetInnerHTML={{ __html: html }} />;
}

export function ShowMath({ children }: { children: React.ReactNode }) {
  const depth = useProgress((state) => state.depth);
  if (depth === "explore") return null;
  return (
    <details className="show-math" open={depth === "master"}>
      <summary>Show the math</summary>
      <div className="show-math-body">{children}</div>
    </details>
  );
}

export function InCode({ code, children }: { code: string; children?: React.ReactNode }) {
  const depth = useProgress((state) => state.depth);
  if (depth !== "master") return null;
  return (
    <details className="show-math in-code" open>
      <summary>In code</summary>
      <div className="show-math-body">
        <pre>
          <code>{code}</code>
        </pre>
        {children}
      </div>
    </details>
  );
}
