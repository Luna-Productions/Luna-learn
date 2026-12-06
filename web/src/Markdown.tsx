import { marked } from "marked";

marked.setOptions({ gfm: true, breaks: false });

/**
 * Renders lesson markdown. The content is authored in this repository and served
 * by our own API, so it is trusted; do not pass user input here.
 */
export function Markdown({ source }: { source: string }) {
  const html = marked.parse(source, { async: false }) as string;
  return <div className="md" dangerouslySetInnerHTML={{ __html: html }} />;
}
