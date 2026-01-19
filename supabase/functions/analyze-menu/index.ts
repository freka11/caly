import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Constants for validation
const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB limit for base64 string
const VALID_IMAGE_TYPES = ["jpeg", "jpg", "png", "webp", "gif"];

// Validate image data format and size
function validateImageData(image: unknown): { valid: boolean; error?: string } {
  if (!image || typeof image !== "string") {
    return { valid: false, error: "No image provided" };
  }

  // Check for base64 data URL format
  const dataUrlMatch = image.match(/^data:image\/([a-zA-Z]+);base64,/);
  if (!dataUrlMatch) {
    return { valid: false, error: "Invalid image format. Expected base64 data URL" };
  }

  // Validate image type
  const imageType = dataUrlMatch[1].toLowerCase();
  if (!VALID_IMAGE_TYPES.includes(imageType)) {
    return { valid: false, error: "Unsupported image type. Use JPEG, PNG, WebP, or GIF" };
  }

  // Check size limit
  if (image.length > MAX_IMAGE_SIZE) {
    return { valid: false, error: "Image too large. Maximum size is 10MB" };
  }

  return { valid: true };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Parse and validate request body
    let requestBody: unknown;
    try {
      requestBody = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ error: "Invalid request format" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { image, mode = "menu", context } = requestBody as {
      image?: unknown;
      mode?: string;
      context?: {
        portionSize?: string;
        cookingMethod?: string;
      };
    };

    // Validate image data
    const validation = validateImageData(image);
    if (!validation.valid) {
      return new Response(
        JSON.stringify({ error: validation.error }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    if (!GEMINI_API_KEY) {
      console.error("Configuration error: GEMINI_API_KEY missing");
      return new Response(
        JSON.stringify({ error: "Server configuration error. API key missing." }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Different prompts based on mode
    const menuSystemPrompt = `You are a nutrition expert AI that analyzes restaurant menu images. 
Extract each food item from the menu and estimate its nutritional content.

For each item, provide:
- name: The exact dish name as shown on the menu
- calories: Estimated calorie count (be realistic based on typical restaurant portions)
- description: Brief description of the dish
- category: One of: starters, main_course, sides, desserts, beverages, other
- protein: Estimated protein in grams
- carbs: Estimated carbohydrates in grams
- fat: Estimated fat in grams
- fiber: Estimated fiber in grams
- isHealthiest: Boolean - mark as true ONLY for the healthiest option within each category (lowest calories with good protein)

IMPORTANT: 
- Be thorough and extract ALL visible menu items
- Provide realistic calorie and macro estimates based on typical restaurant portion sizes
- If prices are visible, you can mention them in the description
- Consider ingredients mentioned and cooking methods for estimation
- For each category, mark exactly ONE item as isHealthiest (the one with best nutrition profile - low calories, good protein)`;

    // Build context hints for food analysis
    let contextHints = "";
    if (mode === "food" && context) {
      const hints: string[] = [];
      if (context.portionSize) {
        hints.push(`The user indicates this is a ${context.portionSize.toUpperCase()} portion size. Adjust calorie estimates accordingly.`);
      }
      if (context.cookingMethod) {
        hints.push(`The user indicates the food is ${context.cookingMethod.toUpperCase()}. Factor this cooking method into your calorie and fat estimates.`);
      }
      if (hints.length > 0) {
        contextHints = "\n\nUSER-PROVIDED CONTEXT:\n" + hints.join("\n");
      }
    }

    const foodSystemPrompt = `You are a nutrition expert AI that analyzes photos of actual food to estimate calories and nutritional content.
Look at the food in the image and identify each distinct food item or dish.

For each food item visible, provide:
- name: A descriptive name for the food (e.g., "Grilled Chicken Breast", "Caesar Salad", "French Fries")
- calories: Estimated calorie count based on the visible portion size
- description: Brief description including estimated portion size (e.g., "Medium portion, approximately 6oz")
- category: One of: protein, carbs, vegetables, fruits, dairy, snacks, beverages, mixed_dish, other
- protein: Estimated protein in grams
- carbs: Estimated carbohydrates in grams
- fat: Estimated fat in grams
- fiber: Estimated fiber in grams
- isHealthiest: Boolean - mark as true ONLY for the healthiest item in the image (best nutrition profile)

IMPORTANT:
- Identify ALL distinct food items visible in the image
- Estimate portion sizes visually and provide realistic calorie estimates
- Consider cooking methods (fried, grilled, steamed) when estimating
- For mixed dishes (like stir-fry or salads), try to estimate the total as one item
- Be conservative with estimates - it's better to slightly overestimate calories${contextHints}`;

    const systemPrompt = mode === "food" ? foodSystemPrompt : menuSystemPrompt;
    const userPromptText = mode === "food"
      ? "Please analyze this food photo and identify all food items with their estimated calories and nutritional content."
      : "Please analyze this restaurant menu image and extract all food items with their estimated calorie counts.";

    // Remove the data URI scheme prefix for Gemini API
    const base64Data = (image as string).replace(/^data:image\/[a-zA-Z]+;base64,/, "");

    const jsonFormat = `

Respond with ONLY a valid JSON object in this exact format, with no markdown code blocks:
{
  "items": [
    {
      "name": "Dish Name",
      "calories": 450,
      "description": "Brief description of the dish",
      "category": "${mode === "food" ? "protein" : "main_course"}",
      "protein": 25,
      "carbs": 40,
      "fat": 15,
      "fiber": 5,
      "isHealthiest": false
    }
  ]
}`;

    // Prepare content for Google Gemini API
    const contents = [
      {
        parts: [
          { text: systemPrompt + jsonFormat },
          { text: userPromptText },
          {
            inline_data: {
              mime_type: "image/jpeg", // Assuming jpeg for simplicity, though we validated types. Gemini handles common types.
              data: base64Data
            }
          }
        ]
      }
    ];

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ contents }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Gemini API processing failed:", response.status, errorText);

      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Too many requests. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({ error: "Unable to process image with AI. Please try again." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!content) {
      console.error("No content in Gemini response");
      return new Response(
        JSON.stringify({ error: "Unable to analyze menu. No response from AI." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse the JSON from the AI response
    let parsedItems;
    try {
      // Cleaning potential markdown code blocks if Gemini adds them despite instructions
      const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, content];
      const jsonStr = jsonMatch[1].trim();
      parsedItems = JSON.parse(jsonStr);
    } catch (parseError) {
      console.error("Failed to parse AI response:", content);
      return new Response(
        JSON.stringify({ error: "Unable to parse menu analysis. Please try again." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify(parsedItems),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Unexpected error in analyze-menu:", error);
    return new Response(
      JSON.stringify({ error: "An unexpected error occurred. Please try again." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
