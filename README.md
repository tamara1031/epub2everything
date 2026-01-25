# epub2everything Suite

A privacy-focused, client-side toolkit to convert **EPUB** books into your target format. Everything happens in your browser—no file uploads, no cloud processing, 100% privacy.

![License](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)
![GitHub Stars](https://img.shields.io/github/stars/tamara1031/epub2everything?style=flat-square)

## 🛠 Features

-   **4-in-1 Toolkit**: Specialized tools for different needs:
    -   **Markdown**: Optimized for Large Language Models (LLMs) with image extraction and link stripping.
    -   **Word (DOCX)**: High-fidelity editable documents for professional editing.
    -   **PDF**: Clean print-ready layout for reading and archiving.
    -   **Gallery**: Visual extractor that lets you preview and download images individually or as a ZIP.
-   **100% Client-Side**: No data leaves your device. Perfect for sensitive or private libraries.
-   **Global Drag & Drop**: Drop files anywhere on the screen to start processing immediately.
-   **Token Estimation**: Real-time token count estimation for LLM contexts.
-   **PWA Support**: Installable on desktop and mobile for an app-like experience.

## 🏗 Project Structure (DDD)

The project follows **Domain-Driven Design (DDD)** principles to separate concerns and ensure maintainability:

```text
src/
├── components/          # Astro UI Components
│   ├── common/          # Shared UI (ToolButton, GitHubButton, etc.)
│   └── converters/      # Specialist tool wrapper components
├── lib/
│   ├── domain/          # Core Business Logic
│   │   ├── epub/        # EPUB Parser & Domain Models
│   │   └── converter/   # Mapping & Conversion Services (Pure Logic)
│   ├── application/     # Application Services (Facades)
│   └── infrastructure/  # External integrations & UI Orchestration
└── pages/               # Entry points (Astro)
```

## 🚀 Quick Start

### 💻 Local Development

1.  **Clone the repository**:
    ```bash
    git clone https://github.com/tamara1031/epub2everything.git
    cd epub2everything
    ```

2.  **Install Dependencies**:
    ```bash
    npm install
    ```

3.  **Start Development Server**:
    ```bash
    npm run dev
    ```
    Visit `http://localhost:4321`.

### 🐳 Using Docker

1.  Run the container:
    ```bash
    docker-compose up -d
    ```

2.  Visit `http://localhost:8080`.

## 🧰 Tech Stack

-   **Frontend**: [Astro](https://astro.build/) (v5) + [Tailwind CSS](https://tailwindcss.com/) (v4)
-   **Architecture**: Domain-Driven Design (DDD)
-   **Processing**: Vanilla TypeScript (Client-side logic)
-   **Key Libraries**: [JSZip](https://stuk.github.io/jszip/), [Turndown](https://github.com/mixmark-io/turndown), [html-docx-js-typescript](https://github.com/tamara1031/epub2everything)

## ⚖️ Legal Disclaimer

This tool does **NOT** provide any functionality to bypass or remove Digital Rights Management (DRM) protection. It is intended strictly for converting DRM-free EPUB files. Please ensure you possess the legal right to process any files you use with this tool.

## 📄 License

MIT License. See [LICENSE](LICENSE) for details.
