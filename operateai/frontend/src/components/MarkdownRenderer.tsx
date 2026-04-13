import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';

interface MarkdownRendererProps {
  content: string;
}

const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  return (
    <ReactMarkdown
      components={{
        code({ node, className, children, ...props }: any) {
          const match = /language-(\w+)/.exec(className || '');
          return !!(node as any)?.properties?.inline && match ? (
            <SyntaxHighlighter
              style={oneDark}
              language={match[1]}
              PreTag="div"
              {...props}
            >
              {String(children).replace(/\n$/, '')}
            </SyntaxHighlighter>
          ) : (
            <code className={className} {...props}>
              {children}
            </code>
          );
        },
        h1: ({ node, ...props }) => <h1 style={{ fontSize: '1.8em', fontWeight: 'bold', marginBottom: '0.5em', marginTop: '1em' }} {...props} />,
        h2: ({ node, ...props }) => <h2 style={{ fontSize: '1.5em', fontWeight: 'bold', marginBottom: '0.5em', marginTop: '0.8em' }} {...props} />,
        h3: ({ node, ...props }) => <h3 style={{ fontSize: '1.3em', fontWeight: 'bold', marginBottom: '0.5em', marginTop: '0.6em' }} {...props} />,
        h4: ({ node, ...props }) => <h4 style={{ fontSize: '1.1em', fontWeight: 'bold', marginBottom: '0.5em', marginTop: '0.5em' }} {...props} />,
        h5: ({ node, ...props }) => <h5 style={{ fontSize: '1em', fontWeight: 'bold', marginBottom: '0.5em', marginTop: '0.4em' }} {...props} />,
        h6: ({ node, ...props }) => <h6 style={{ fontSize: '0.9em', fontWeight: 'bold', marginBottom: '0.5em', marginTop: '0.3em' }} {...props} />,
        p: ({ node, ...props }) => <p style={{ marginBottom: '0.5em', lineHeight: '1.6' }} {...props} />,
        ul: ({ node, ...props }) => <ul style={{ paddingLeft: '1.5em', marginBottom: '0.5em', lineHeight: '1.6' }} {...props} />,
        ol: ({ node, ...props }) => <ol style={{ paddingLeft: '1.5em', marginBottom: '0.5em', lineHeight: '1.6' }} {...props} />,
        li: ({ node, ...props }) => <li style={{ marginBottom: '0.2em' }} {...props} />,
        blockquote: ({ node, ...props }) => (
          <blockquote
            style={{
              borderLeft: '4px solid #ddd',
              paddingLeft: '1em',
              marginLeft: '0',
              fontStyle: 'italic',
              color: '#666',
              margin: '0.5em 0'
            }}
            {...props}
          />
        ),
        a: ({ node, ...props }) => <a style={{ color: '#1890ff', textDecoration: 'underline' }} {...props} />,
        strong: ({ node, ...props }) => <strong style={{ fontWeight: 'bold' }} {...props} />,
        em: ({ node, ...props }) => <em style={{ fontStyle: 'italic' }} {...props} />,
      }}
    >
      {content}
    </ReactMarkdown>
  );
};

export default MarkdownRenderer;