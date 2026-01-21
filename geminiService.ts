
import { GoogleGenAI } from "@google/genai";
import { UniformConfig, ViewType, NumberStyle, MaterialType } from "./types";

const getModel = () => {
  return 'gemini-3-pro-image-preview';
};

// Helper for exponential backoff
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export async function generateUniformImage(
  mockupBase64: string,
  config: UniformConfig,
  view: ViewType,
  attempt: number = 1
): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const viewPrompts: Record<ViewType, string> = {
    FRONT: "FULL BODY FRONT VIEW. The athlete is facing the camera directly in a professional neutral athletic stance.",
    BACK: "FULL BODY BACK VIEW. The athlete is facing away from the camera, showing the full jersey back, nameplate, and shorts back.",
    LEFT_SIDE: "FULL BODY LEFT SIDE PROFILE VIEW. The athlete is turned 90 degrees to the left, showing sleeve details and side of shorts.",
    RIGHT_SIDE: "FULL BODY RIGHT SIDE PROFILE VIEW. The athlete is turned 90 degrees to the right, showing sleeve details and side of shorts."
  };

  const materialDescriptions: Record<MaterialType, string> = {
    [MaterialType.COOLMESH]: "FABRIC: LITTLE EMPIRE COOLMESH. High-fidelity perforated breathable mesh. Visible micro-holes. Lightweight, airy structure. Slight transparency in high-stretch areas.",
    [MaterialType.SPANDEX]: "FABRIC: LITTLE EMPIRE SPANDEX. Smooth compression fabric. High stretch, body-hugging fit. Subtle athletic sheen. Muscle definition visible. No holes.",
    [MaterialType.DRYFIT]: "FABRIC: LITTLE EMPIRE DRYFIT. Matte performance fabric. Sweat-wicking appearance. Subtle fabric grain. Balanced athletic stretch."
  };

  const customizations = `
    - PLAYER NAME: "${config.playerName || 'NAME'}" (Centered on back, readable)
    - JERSEY NUMBER: "${config.jerseyNumber || '00'}" (Front, Back, Shoulders)
    - ${materialDescriptions[config.material]}
    - COLOR CONTROL (STRICT):
        * PRIMARY (Body): ${config.primaryColor || 'Match mockup'}
        * SECONDARY (Panels/Sleeves): ${config.secondaryColor || 'Match mockup'}
        * ACCENT (Trims/Outlines): ${config.accentColor || 'Match mockup'}
    - NUMBER STYLE: ${config.numberStyle === NumberStyle.TACKLE_TWILL ? 
      "TACKLE TWILL: Physically raised fabric patches with visible heavy-duty ZIG-ZAG embroidery stitching." : 
      "SUBLIMATED: Flat printed graphics, ink embedded in fabric."}
  `;

  const prompt = `
    LITTLE EMPIRE SPORTS PRODUCT VISUALIZATION ENGINE:
    - OBJECTIVE: Generate a high-resolution full-body photoshoot of a 7v7 football uniform.
    - MODEL: ONE AND ONLY ONE CONSISTENT BLACK MALE ATHLETE. Muscular build, specific face, short haircut. Identity MUST be identical across all views.
    - ATTIRE: Full jersey and matching shorts. NO helmet. NO pads.
    
    UNIFORM INTEGRITY:
    - Apply the uploaded design EXACTLY.
    - Colors, patterns, and placements must be factory-accurate.
    - Match jersey and shorts perfectly.
    
    VISUAL STYLE:
    - VIEW: ${viewPrompts[view]}
    - BACKGROUND: Professional football stadium field. Shallow depth of field.
    - LIGHTING: Studio-grade sports lighting. Sharp focus on fabric and details.
    - QUALITY: 16K target, clean, commercial-ready.
    
    STRICT RULES:
    - NO MANNEQUINS. NO HELMETS.
    - CLEAN BRANDING: Remove external logos or watermarks.
    - ${customizations}
  `;

  try {
    const response = await ai.models.generateContent({
      model: getModel(),
      contents: {
        parts: [
          {
            inlineData: {
              data: mockupBase64.split(',')[1],
              mimeType: 'image/png',
            },
          },
          { text: prompt },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: config.aspectRatio,
          imageSize: "4K"
        }
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image data returned from API");
  } catch (error: any) {
    const isRetryable = error.message?.includes("Deadline expired") || 
                        error.status === "UNAVAILABLE" || 
                        error.code === 503;

    if (isRetryable && attempt < 3) {
      const waitTime = Math.pow(2, attempt) * 1000;
      await sleep(waitTime);
      return generateUniformImage(mockupBase64, config, view, attempt + 1);
    }

    if (error.message?.includes("Requested entity was not found")) {
      throw new Error("API_KEY_RESET_REQUIRED");
    }
    
    console.error("Gemini API Error:", error);
    throw error;
  }
}
