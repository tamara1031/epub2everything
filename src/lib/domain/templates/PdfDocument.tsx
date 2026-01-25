import React from 'react';

export interface PdfChapter {
    id: string;
    title?: string;
    content: string; // HTML content
}

export interface PdfDocumentProps {
    title: string;
    author?: string;
    chapters: PdfChapter[];
}

export const PdfDocument: React.FC<PdfDocumentProps> = ({ title, author, chapters }) => {
    return (
        <html>
            <head>
                <meta charSet="utf-8" />
                <style dangerouslySetInnerHTML={{
                    __html: `
                    body { font-family: sans-serif; line-height: 1.6; max-width: 800px; margin: 40px auto; padding: 20px; }
                    img { max-width: 100%; height: auto; display: block; margin: 20px auto; }
                    h1, h2, h3 { color: #333; }
                    .page-break { page-break-after: always; }
                    .chapter { margin-bottom: 40px; }
                    @media print {
                        body { margin: 0; padding: 0; }
                        .no-print { display: none; }
                    }
                `}} />
            </head>
            <body>
                <h1>{title}</h1>
                {author && <p><strong>Author:</strong> {author}</p>}
                <hr />

                {chapters.map((chapter, index) => (
                    <React.Fragment key={index}>
                        <div className="chapter" dangerouslySetInnerHTML={{ __html: chapter.content }} />
                        <div className="page-break" />
                    </React.Fragment>
                ))}
            </body>
        </html>
    );
};
