import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownPaneProps {
  markdown: string;
}

export function MarkdownPane({ markdown }: MarkdownPaneProps) {
  return (
    <div className="phascolar-prose text-slate-700 dark:text-slate-300 [&_h2]:text-slate-900 dark:[&_h2]:text-slate-100 [&_h3]:text-slate-900 dark:[&_h3]:text-slate-100 [&_strong]:text-slate-900 dark:[&_strong]:text-slate-100 [&_code]:bg-slate-100 [&_code]:text-slate-800 dark:[&_code]:bg-slate-800 dark:[&_code]:text-slate-200 [&_pre]:bg-slate-100 [&_pre]:text-slate-900 dark:[&_pre]:bg-slate-950 dark:[&_pre]:text-slate-100 [&_blockquote]:bg-slate-50 [&_blockquote]:border [&_blockquote]:border-slate-200 [&_blockquote]:text-slate-600 dark:[&_blockquote]:bg-slate-800/60 dark:[&_blockquote]:border-slate-700 dark:[&_blockquote]:text-slate-300">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
    </div>
  );
}
