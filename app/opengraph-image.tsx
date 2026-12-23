import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Litman Technologies, Kakamega";

// The picture shown when a link is shared on WhatsApp or social media
export default function Image() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 80,
        background: "#040d08",
        color: "white",
      }}
    >
      <div style={{ fontSize: 80, color: "#0df205" }}>Litman Technologies</div>
      <div style={{ fontSize: 44, marginTop: 24 }}>
        Phones, laptops and accessories in Kakamega
      </div>
      <div style={{ fontSize: 36, marginTop: 40 }}>Order on WhatsApp</div>
    </div>,
    size,
  );
}
