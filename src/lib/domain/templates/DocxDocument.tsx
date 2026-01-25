import React from 'react';

export interface DocxChapter {
    id: string;
    content: string; // HTML content
}

export interface DocxDocumentProps {
    title: string;
    author?: string;
    chapters: DocxChapter[];
}

export const DocxDocument: React.FC<DocxDocumentProps> = ({ title, author, chapters }) => {
    return (
        <html>
            <head>
                <meta charSet="utf-8" />
            </head>
            <body>
                <h1>{title}</h1>
                {author && <p><strong>Author:</strong> {author}</p>}
                <hr />

                {chapters.map((chapter, index) => (
                    <React.Fragment key={index}>
                        <div dangerouslySetInnerHTML={{ __html: chapter.content }} />
                        <br style={{ pageBreakAfter: 'always' }} />
                    </React.Fragment>
                ))}
            </body>
        </html>
    );
};
