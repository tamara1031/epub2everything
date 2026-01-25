# epub2everything

A privacy-focused, client-side tool to convert **EPUB** books into **LLM-ready context chunks** (Markdown or DOCX). Everything happens in your browser—no file uploads to external servers.

![License](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)
![GitHub Stars](https://img.shields.io/github/stars/tamara1031/epub2everything?style=flat-square)

## Features

-   **100% Client-Side**: Files are processed locally in your browser using JavaScript. No data ever leaves your device.
-   **Multi-File Upload**: Drag and drop multiple EPUBs at once.
-   **LLM-Ready Output**: optimised for feeding into Large Language Models (LLMs) like Claude, ChatGPT, or Gemini.
-   **Image & Link Stripping**: Options to remove images and links to save tokens and reduce noise.
-   **Token Estimation**: Real-time estimate of token count for generated content.
-   **Export Formats**: Support for **Markdown** (.md) and **Microsoft Word** (.docx).
-   **Modern UI**: Beautiful, "Neo-Minimalism" inspired interface.

## Quick Start

### 🐳 Using Docker (Recommended)

You can run `epub2everything` locally using Docker, which ensures a consistent environment.

1.  Clone the repository:
    ```bash
    git clone https://github.com/tamara1031/epub2everything.git
    cd epub2everything
    ```

2.  Start the container:
    ```bash
    docker-compose up -d
    ```

3.  Open your browser and visit:
    http://localhost:8080

### 💻 Local Development

If you prefer to run it without Docker or want to contribute:

1.  **Install Dependencies**:
    ```bash
    npm install
    ```

2.  **Start Development Server**:
    ```bash
    npm run dev
    ```
    Visit `http://localhost:4321`.

3.  **Build for Production**:
    ```bash
    npm run build
    ```

## Tech Stack

-   **Framework**: [Astro](https://astro.build/) (v5)
-   **Styling**: [Tailwind CSS](https://tailwindcss.com/) (v4)
-   **Logic**: Vanilla TypeScript (No React dependency!)
-   **EPUB Parsing**: [JSZip](https://stuk.github.io/jszip/) + DOMParser
-   **Conversion**: [Turndown](https://github.com/mixmark-io/turndown) (HTML to MD), [html-docx-js](https://github.com/evidenceprime/html-docx-js)

## Legal Disclaimer

This tool does **NOT** provide any functionality to bypass or remove Digital Rights Management (DRM) protection from eBooks. It is intended strictly for converting DRM-free EPUB files (e.g., self-authored content, public domain works, or DRM-free purchases).

**Important:**
- Do not use this tool for files that are protected by DRM (e.g., most books from Kindle, Kobo, etc.).
- Using this tool for copyright infringement is strictly prohibited.
- Please ensure you comply with all applicable laws regarding the use of this tool.
- The author of this tool is not responsible for any legal consequences arising from the misuse of this tool.

## License

MIT License. See [LICENSE](LICENSE) for details.
