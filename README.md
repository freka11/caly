# CalorieScan - AI Menu & Food Calorie Analyzer

CalorieScan is an intelligent web application that helps you track your nutrition by analyzing photos of restaurant menus or actual food items. It uses Google Gemini AI to estimate calories and macronutrients instantly.

## Features

- **Menu Analysis**: Upload a photo of a restaurant menu to extract dishes and calorie estimates.
- **Food Analysis**: Snap a photo of your meal to get nutritional breakdown (calories, protein, carbs, fat).
- **Contextual Awareness**: Improve accuracy by specifying portion sizes and cooking methods.
- **Privacy Focused**: No personal data is stored permanently; images are processed in real-time.

## Tech Stack

- **Frontend**: React, standard Vite, TypeScript, Tailwind CSS, shadcn/ui.
- **Backend**: Supabase (Edge Functions).
- **AI**: Google Gemini 1.5 Flash.

## Prerequisites

- Node.js & npm (or bun/yarn/pnpm)
- A Supabase project (for Edge Functions)
- A Google Cloud API Key (for Gemini)

## Getting Started

### 1. Clone the repository

```bash
git clone <repository-url>
cd calorie-scan
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Setup

Create a `.env` file in the root directory (optional, mainly for Supabase integration details if needed locally).

### 4. Supabase Setup

This project uses Supabase Edge Functions. You need to link it to your Supabase project.

1. Install Supabase CLI: `npm install -g supabase`
2. Login: `supabase login`
3. Link your project: `supabase link --project-ref <your-project-id>`

### 5. API Key Configuration

You need to set the `GEMINI_API_KEY` for the Edge Function to work.

1. Get an API key from [Google AI Studio](https://aistudio.google.com/).
2. Set the secret in Supabase:
   ```bash
   supabase secrets set GEMINI_API_KEY=your_api_key_here
   ```

### 6. Run Locally

Start the development server:

```bash
npm run dev
```

To run the backend functions locally:

```bash
supabase start
supabase functions serve
```

## Deployment

Build the frontend:

```bash
npm run build
```

Deploy the functions:

```bash
supabase functions deploy analyze-menu
```
