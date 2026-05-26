import { useState } from "react";
import "./App.css";

function App() {
  const [screen, setScreen] = useState("home");
  const [prompt, setPrompt] = useState("");
  const [slides, setSlides] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);

  async function generateSlides() {
    if (!prompt.trim() || loading) return;

    setLoading(true);

    const response = await fetch("http://127.0.0.1:8000/generate-slides", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prompt }),
    });

    const data = await response.json();

    const slidesWithTextSettings = data.map((slide) => ({
      ...slide,
      text_color: "#ffffff",
      text_size: 36,
      text_x: 50,
      text_y: 45,
      text_bold: true,
      text_font: "Impact",
    }));

    setSlides(slidesWithTextSettings);
    setCurrentSlide(0);
    setScreen("editor");
    setLoading(false);
  }

  function updateSlide(field, value) {
    const copy = [...slides];
    copy[currentSlide][field] = value;
    setSlides(copy);
  }

  function analyzeImageForText(e) {
    const img = e.target;

    if (!slide) return;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;

    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const zones = [
      { name: "top", x: 0.15, y: 0.15 },
      { name: "middle", x: 0.5, y: 0.45 },
      { name: "bottom", x: 0.5, y: 0.72 },
  ];

  let bestZone = null;
  let bestScore = Infinity;

  zones.forEach((zone) => {
    const sampleWidth = canvas.width * 0.7;
    const sampleHeight = canvas.height * 0.18;

    const startX = Math.floor(canvas.width * zone.x - sampleWidth / 2);
    const startY = Math.floor(canvas.height * zone.y - sampleHeight / 2);

    const imageData = ctx.getImageData(
      Math.max(0, startX),
      Math.max(0, startY),
      Math.floor(sampleWidth),
      Math.floor(sampleHeight)
    );

    let brightnessTotal = 0;
    let contrastTotal = 0;
    let previousBrightness = null;

    for (let i = 0; i < imageData.data.length; i += 4) {
      const r = imageData.data[i];
      const g = imageData.data[i + 1];
      const b = imageData.data[i + 2];

      const brightness = (r + g + b) / 3;
      brightnessTotal += brightness;

      if (previousBrightness !== null) {
        contrastTotal += Math.abs(brightness - previousBrightness);
      }

      previousBrightness = brightness;
    }

    const pixels = imageData.data.length / 4;
    const averageBrightness = brightnessTotal / pixels;
    const averageContrast = contrastTotal / pixels;

    const score = averageContrast;

    if (score < bestScore) {
      bestScore = score;
      bestZone = {
        ...zone,
        brightness: averageBrightness,
      };
    }
  });

  if (!bestZone) return;

  const copy = [...slides];

  copy[currentSlide] = {
    ...copy[currentSlide],
    text_x: bestZone.x * 100,
    text_y: bestZone.y * 100,
    text_color: bestZone.brightness > 135 ? "#111111" : "#ffffff",
    text_size: copy[currentSlide].caption.length > 60 ? 28 : 36,
  };

  setSlides(copy);
}

  function handlePromptKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      generateSlides();
    }
  }

  function handleDrag(e) {
    if (!dragging || !slide) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    updateSlide("text_x", Math.max(5, Math.min(95, x)));
    updateSlide("text_y", Math.max(5, Math.min(90, y)));
  }

  function goHome() {
    setScreen("home");
  }

  function exportSlides() {
    alert("Export feature is next. This button will create final TikTok-ready images.");
  }

  const slide = slides[currentSlide];

  if (screen === "home") {
    return (
      <div className="home-page">
        <nav className="navbar">
          <div className="logo">SlideForge AI</div>
          <button className="nav-button">Local AI Builder</button>
        </nav>

        <main className="hero">
          <div className="hero-left">
            <p className="eyebrow">AI slideshow creator for small businesses</p>

            <h1>Create TikTok-ready slideshow ads in minutes.</h1>

            <p className="hero-subtitle">
              Type in your business idea and generate editable slides with
              captions, image prompts, and text overlays built for TikTok-style
              posts.
            </p>

            <div className="prompt-box">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={handlePromptKeyDown}
                placeholder="Example: Make a TikTok slideshow for a luxury lawn care company targeting busy homeowners..."
              />

              <button onClick={generateSlides} disabled={loading}>
                {loading ? "Generating..." : "Generate Slideshow"}
              </button>
            </div>

            <div className="features">
              <span>Editable text</span>
              <span>AI captions</span>
              <span>TikTok-style preview</span>
            </div>
          </div>

          <div className="hero-right">
            <div className="mock-phone">
              <div className="mock-image"></div>
              <div className="mock-text">Stop wasting time. <br /> Create better ads.</div>
              <div className="mock-dots">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="editor-page">
      <nav className="editor-navbar">
        <div className="logo">SlideForge AI</div>

        <div className="editor-actions">
          <button onClick={goHome}>Home / New Idea</button>
          <button className="export-button" onClick={exportSlides}>
            Export Slides
          </button>
        </div>
      </nav>

      {slide && (
        <main className="editor-layout">
          <section className="slide-browser">
            <h3>Slides</h3>

            {slides.map((item, index) => (
              <button
                key={index}
                className={
                  index === currentSlide ? "slide-thumb active-thumb" : "slide-thumb"
                }
                onClick={() => setCurrentSlide(index)}
              >
                Slide {item.slide_number}
              </button>
            ))}
          </section>

          <section className="preview-section">
            <div
              className="phone-preview"
              onMouseMove={handleDrag}
              onMouseUp={() => setDragging(false)}
              onMouseLeave={() => setDragging(false)}
            >
              <img
                src={slide.image_url}
                alt="slide"
                onLoad={analyzeImageForText}
              />

              <div
                className="overlay-text"
                onMouseDown={() => setDragging(true)}
                style={{
                  color: slide.text_color,
                  fontSize: `${slide.text_size}px`,
                  left: `${slide.text_x}%`,
                  top: `${slide.text_y}%`,
                  fontWeight: slide.text_bold ? "900" : "400",
                  fontFamily: slide.text_font,
                }}
              >
                {slide.caption}
              </div>

              <div className="slide-dots">
                {slides.map((_, index) => (
                  <span
                    key={index}
                    className={index === currentSlide ? "dot active" : "dot"}
                  />
                ))}
              </div>
            </div>

            <div className="preview-nav">
              <button
                onClick={() =>
                  setCurrentSlide((currentSlide - 1 + slides.length) % slides.length)
                }
              >
                Previous
              </button>

              <button
                onClick={() =>
                  setCurrentSlide((currentSlide + 1) % slides.length)
                }
              >
                Next
              </button>
            </div>
          </section>

          <section className="side-panel">
            <h2>Slide {slide.slide_number}</h2>

            <label>Text on Image</label>
            <textarea
              value={slide.caption}
              onChange={(e) => updateSlide("caption", e.target.value)}
            />

            <label>Text Color</label>
            <input
              type="color"
              value={slide.text_color}
              onChange={(e) => updateSlide("text_color", e.target.value)}
            />

            <label>Text Size</label>
            <input
              type="range"
              min="18"
              max="80"
              value={slide.text_size}
              onChange={(e) => updateSlide("text_size", Number(e.target.value))}
            />

            <label>Font</label>
            <select
              value={slide.text_font}
              onChange={(e) => updateSlide("text_font", e.target.value)}
            >
              <option value="Impact">Impact</option>
              <option value="Arial">Arial</option>
              <option value="Georgia">Georgia</option>
              <option value="Verdana">Verdana</option>
              <option value="Trebuchet MS">Trebuchet MS</option>
              <option value="Courier New">Courier New</option>
            </select>

            <button
              className={slide.text_bold ? "active-button" : ""}
              onClick={() => updateSlide("text_bold", !slide.text_bold)}
            >
              {slide.text_bold ? "Bold: On" : "Bold: Off"}
            </button>

            <label>Image Prompt</label>
            <textarea
              value={slide.image_prompt}
              onChange={(e) => updateSlide("image_prompt", e.target.value)}
            />

            <label>TikTok Caption Suggestion</label>
            <textarea
              value="Need better results? Try this today. #smallbusiness #marketing"
              readOnly
            />
          </section>
        </main>
      )}
    </div>
  );
}

export default App;