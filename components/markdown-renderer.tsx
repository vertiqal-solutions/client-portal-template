'use client'

import ReactMarkdown from 'react-markdown'
import { cn } from '@/lib/utils'

interface MarkdownRendererProps {
  content: string
  className?: string
}

export function MarkdownRenderer({ content, className }: MarkdownRendererProps) {
  return (
    <ReactMarkdown
      className={cn(
        'prose prose-sm prose-invert max-w-none break-words overflow-wrap-anywhere',
        'prose-p:my-1 prose-p:leading-relaxed prose-p:break-words',
        'prose-ul:my-1 prose-li:my-0 prose-li:break-words',
        'prose-code:text-xs prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:break-all',
        'prose-strong:font-semibold prose-strong:text-foreground',
        'prose-em:italic',
        'prose-a:text-primary prose-a:no-underline hover:prose-a:underline prose-a:break-words',
        'prose-pre:overflow-x-auto prose-pre:max-w-full',
        className
      )}
      components={{
        // Ensure links open in new tab
        a: ({ node, ...props }) => (
          <a {...props} target="_blank" rel="noopener noreferrer" className="break-words" />
        ),
        // Prevent images from breaking layout
        img: ({ node, ...props }) => (
          <img {...props} className="max-w-full h-auto rounded" />
        ),
        // Wrap code blocks properly
        code: ({ node, ...props }) => (
          <code {...props} className="break-all" />
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  )
}

