from fastapi import FastAPI
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from src.image_generator import create_placeholder
import ollama
import json

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount(
    "/images",
    StaticFiles(directory="outputs/images"),
    name="images"
)


class SlideRequest(BaseModel):
    prompt: str


@app.get("/")
def home():
    return {"message": "AI Slideshow API running"}


@app.post("/generate-slides")
def generate_slides(request: SlideRequest):
    response = ollama.chat(
        model="llama3.2",
        format="json",
        messages=[
            {
                "role": "system",
                "content": """
Return ONLY valid JSON.
No markdown.
No explanation.

The JSON must be an object with this exact structure:

{
  "slides": [
    {
      "slide_number": 1,
      "caption": "short on-image hook",
      "image_prompt": "realistic vertical commercial photo prompt",
      "tiktok_caption": "longer TikTok caption suggestion"
    }
  ]
}

Create exactly 6 slides.

Rules for "caption":
- This is the text shown ON the image.
- Keep it short, punchy, and easy to read.
- Prefer 3 to 8 words.
- Avoid long full sentences.
- Make it feel like TikTok slideshow text.
- Examples:
  - "Stop wasting weekends"
  - "Your lawn deserves better"
  - "Clean cuts every week"
  - "Book before summer hits"

Rules for "tiktok_caption":
- This is the longer caption suggestion for the TikTok post.
- Include a simple call to action.
- Include a few relevant hashtags.
- Make it sound natural, not robotic.

Rules for "image_prompt":
- The image prompt must describe a realistic vertical commercial photo.
- Always start with "Realistic commercial photo of..."
- Make it look like a real business marketing image.
- Prefer wide shots or medium-wide shots.
- Avoid close-up human faces.
- Avoid hands being the main focus.
- If a person is included, place them from behind, from the side, or from a distance.
- Focus on the business environment, tools, workspace, products, equipment, or finished result.
- Avoid cartoon, anime, illustration, painting, CGI, or stylized art.
- The image should look suitable for a professional TikTok slideshow ad.
- Use natural lighting and realistic colors.
- Do not ask for text, logos, or watermarks inside the image.

Good image prompt example:
"Realistic commercial photo of a professional lawn care worker mowing a well-maintained suburban lawn, worker viewed from behind and from a distance, modern upscale home in the background, natural daylight, realistic grass texture, clean composition, vertical social media ad, realistic colors"

Bad image prompt example:
"close-up portrait of a man mowing a lawn with detailed hands"
"""
            },
            {
                "role": "user",
                "content": request.prompt
            }
        ]
    )

    content = response["message"]["content"]
    data = json.loads(content)

    for slide in data["slides"]:
        filename = f"slide_{slide['slide_number']}.png"

        create_placeholder(
            slide["caption"],
            filename
        )

        slide["image_url"] = (
            f"http://127.0.0.1:8000/images/{filename}"
        )

    return data["slides"]