"use client";

import {
  useEffect, useRef, useImperativeHandle, forwardRef,
  useState, useCallback,
} from "react";

// ── canvas drawing ──────────────────────────────────────────────────────────

const CHARS = "23456789abcdefghjkmnpqrstuvwxyz";
const LEN = 5;

function genCode() {
  return Array.from({ length: LEN }, () =>
    CHARS[Math.floor(Math.random() * CHARS.length)]
  ).join("");
}

function drawCaptcha(canvas: HTMLCanvasElement, code: string) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const W = canvas.width, H = canvas.height;

  ctx.fillStyle = "#f9f6ee";
  ctx.fillRect(0, 0, W, H);

  // Noise lines
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(Math.random() * W, Math.random() * H);
    ctx.bezierCurveTo(
      Math.random() * W, Math.random() * H,
      Math.random() * W, Math.random() * H,
      Math.random() * W, Math.random() * H,
    );
    ctx.strokeStyle = `hsla(${Math.random() * 360},60%,55%,0.55)`;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Characters
  const cw = W / LEN;
  code.split("").forEach((ch, i) => {
    ctx.save();
    ctx.translate(cw * i + cw / 2, H / 2 + (Math.random() - 0.5) * 8);
    ctx.rotate((Math.random() - 0.5) * 0.45);
    ctx.font = `bold ${20 + Math.random() * 6}px Arial, sans-serif`;
    ctx.fillStyle = `hsl(${Math.random() * 360},65%,28%)`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  });

  // Noise dots
  for (let i = 0; i < 40; i++) {
    ctx.beginPath();
    ctx.arc(Math.random() * W, Math.random() * H, Math.random() * 1.5, 0, Math.PI * 2);
    ctx.fillStyle = `hsla(${Math.random() * 360},60%,40%,0.5)`;
    ctx.fill();
  }
}

// ── public handle ───────────────────────────────────────────────────────────

export interface ImageCaptchaHandle {
  /** Returns true if the user's input matches the current code; refreshes on failure. */
  validate: () => boolean;
  /** Regenerates the image and clears the input. */
  refresh: () => void;
}

interface ImageCaptchaProps {
  /** Accent colour used for the canvas border and the "Generate new code" link. */
  brandColor?: string;
  /** Extra wrapper class (for Bootstrap column layouts etc.) */
  className?: string;
}

// ── component ───────────────────────────────────────────────────────────────

const ImageCaptcha = forwardRef<ImageCaptchaHandle, ImageCaptchaProps>(
  function ImageCaptcha({ brandColor = "#42328f", className }, ref) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const codeRef   = useRef("");
    const inputRef  = useRef("");
    const [input, setInput]       = useState("");
    const [errorMsg, setErrorMsg] = useState("");

    const refresh = useCallback(() => {
      const code = genCode();
      codeRef.current  = code;
      inputRef.current = "";
      setInput("");
      setErrorMsg("");
      if (canvasRef.current) drawCaptcha(canvasRef.current, code);
    }, []);

    useEffect(() => { refresh(); }, [refresh]);

    useImperativeHandle(ref, () => ({
      validate: () => {
        const trimmed = inputRef.current.trim();
        if (!trimmed) {
          setErrorMsg("Please enter the captcha code");
          return false;
        }
        const ok = trimmed.toLowerCase() === codeRef.current.toLowerCase();
        if (!ok) { setErrorMsg("Invalid captcha code. Please try again."); }
        return ok;
      },
      refresh,
    }));

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      inputRef.current = e.target.value;
      setInput(e.target.value);
      setErrorMsg("");
    };

    return (
      <div className={className}>
        <div style={{ display: "inline-flex", gap: "0.75rem", alignItems: "flex-start" }}>
          {/* Canvas + regenerate */}
          <div style={{ flexShrink: 0 }}>
            <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "#444", marginBottom: "0.3rem" }}>
              Captcha Code:<span style={{ color: "red" }}>*</span>
            </label>
            <canvas
              ref={canvasRef}
              width={140}
              height={42}
              style={{
                border: `1.5px solid ${errorMsg ? "#e53935" : brandColor}`,
                borderRadius: "6px",
                display: "block",
                cursor: "pointer",
              }}
              title="Click to refresh"
              onClick={refresh}
            />
            <button
              type="button"
              onClick={refresh}
              style={{
                marginTop: "0.3rem", background: "none", border: "none",
                padding: 0, color: brandColor, fontSize: "0.75rem",
                cursor: "pointer", textDecoration: "underline", display: "block",
              }}
            >
              Generate new code
            </button>
          </div>

          {/* Input */}
          <div style={{ width: 140 }}>
            <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "#444", marginBottom: "0.3rem" }}>
              Enter Captcha:
            </label>
            <input
              type="text"
              value={input}
              onChange={handleChange}
              placeholder="Enter Code"
              autoComplete="off"
              maxLength={LEN}
              style={{
                display: "block", width: "100%",
                padding: "0.65rem 0.85rem",
                border: `1.5px solid ${errorMsg ? "#e53935" : "#ddd"}`,
                borderRadius: "7px", fontSize: "0.9rem", color: "#333",
                background: "#fafafa", outline: "none",
                boxSizing: "border-box", letterSpacing: "0.15em",
              }}
            />
            {errorMsg && (
              <div style={{ fontSize: "0.75rem", color: "#e53935", marginTop: "0.25rem" }}>
                {errorMsg}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
);

export default ImageCaptcha;
