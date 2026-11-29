<img width="1917" height="902" alt="image" src="https://github.com/user-attachments/assets/c25ee72c-3de2-4fd1-b140-62ecc40583ea" />






# DSA Instructor

A strict AI-powered Data Structures and Algorithms instructor built with Node.js, Express, and the Google Gemini API.

The web interface teaches DSA step by step, starting with brute-force reasoning and progressing to optimized C++17 solutions. It supports Markdown responses, syntax-highlighted code, copyable code blocks, and persistent chat history in the browser.

## Features

- AI-assisted DSA tutoring with C++17 solutions
- Brute-force explanations before optimized approaches
- Complexity analysis and problem-solving prompts
- Multiple chat sessions stored in `localStorage`
- Markdown and C++ syntax highlighting
- Copy-to-clipboard code blocks
- Responsive desktop and mobile interface

## Tech Stack

- Node.js
- Express
- Google Gen AI SDK
- Vanilla HTML, CSS, and JavaScript
- Google Gemini API

## Project Structure

```text
DSA/
|-- public/
|   |-- index.html
|   |-- script.js
|   `-- style.css
|-- server/
|   `-- index.js
|-- .env
|-- package.json
`-- README.md
```

## Prerequisites

- Node.js 18 or newer
- A valid Google Gemini API key

Create the API key from Google AI Studio:

<https://aistudio.google.com/app/apikey>

## Setup

1. Open a terminal in the `DSA` directory:

   ```powershell
   cd C:\Users\shubh\OneDrive\Desktop\API_Int\DSA
   ```

2. Install dependencies:

   ```powershell
   npm install
   ```

3. Create a `.env` file in the `DSA` directory:

   ```env
   GEMINI_API_KEY=your_gemini_api_key
   GEMINI_MODEL=gemini-3.5-flash-lite
   PORT=3000
   ```

   `GEMINI_MODEL` and `PORT` are optional. The server defaults to `gemini-3.5-flash-lite` and port `3000`.

Never commit `.env` or expose your API key in source files.

## Running the Application

Start the server:

```powershell
npm start
```

Open <http://localhost:3000> in a browser.

To use a different port:

```powershell
$env:PORT="8080"; npm start
```

## API Endpoints

### Health Check

```text
GET /api/health
```

Returns the server status and configured Gemini model.

### Chat

```text
POST /api/chat
Content-Type: application/json
```

Request body:

```json
{
  "message": "Explain binary search",
  "previousInteractionId": "optional-interaction-id"
}
```

Successful response:

```json
{
  "reply": "Generated DSA instructor response",
  "interactionId": "gemini-interaction-id"
}
```

`previousInteractionId` preserves conversation context between requests.

## Troubleshooting

- `GEMINI_API_KEY is missing`: add the key to `DSA/.env`.
- `API key not valid`: revoke the old key and set a newly generated key.
- `Gemini request failed`: verify the model name, API access, and network connection.
- Server does not open: check that port `3000` is available or set a different `PORT`.
