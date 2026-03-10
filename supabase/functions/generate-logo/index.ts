import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: {
          headers: { Authorization: req.headers.get("Authorization")! },
        },
      }
    );

    // Get user from auth
    const {
      data: { user },
      error: userError,
    } = await supabaseClient.auth.getUser();

    if (userError || !user) {
      throw new Error("Unauthorized");
    }

    const { brandName, slogan, description, logoType } = await req.json();

    if (!brandName || !logoType) {
      throw new Error("Brand name and logo type are required");
    }

    console.log("Generating logo for:", brandName, logoType);

    // Construct prompt for AI
    const prompt = `Create a professional ${logoType} logo for "${brandName}". ${
      slogan ? `Tagline: "${slogan}". ` : ""
    }${
      description ? `Additional context: ${description}. ` : ""
    }The logo should be clean, scalable, and visually striking. Style: ${logoType}. High quality, transparent background preferred.`;

    console.log("Prompt:", prompt);

    // Call Lovable AI to generate image
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-image-preview",
          messages: [
            {
              role: "user",
              content: prompt,
            },
          ],
          modalities: ["image", "text"],
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        throw new Error("Rate limit exceeded. Please try again later.");
      }
      if (response.status === 402) {
        throw new Error("AI credits exhausted. Please add funds to continue.");
      }
      
      throw new Error("Failed to generate logo");
    }

    const data = await response.json();
    console.log("AI response received");

    const imageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;

    if (!imageUrl) {
      throw new Error("No image generated");
    }

    // Save to database
    const { data: logoData, error: insertError } = await supabaseClient
      .from("logos")
      .insert({
        user_id: user.id,
        brand_name: brandName,
        slogan: slogan || null,
        description: description || null,
        logo_type: logoType,
        image_url: imageUrl,
      })
      .select()
      .single();

    if (insertError) {
      console.error("Database error:", insertError);
      throw insertError;
    }

    console.log("Logo saved to database");

    return new Response(JSON.stringify({ success: true, logo: logoData }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("Error in generate-logo:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});