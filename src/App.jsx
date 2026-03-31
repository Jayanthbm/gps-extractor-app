import { useState } from "react";
import * as exifr from "exifr";
import heic2any from "heic2any";
import "./App.css";

export default function App() {
  const [preview, setPreview] = useState(null);
  const [gps, setGps] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setError("");
    setGps(null);
    setCopied(false);

    const fileType = file.type.toLowerCase();
    const fileName = file.name.toLowerCase();

    // Supported formats
    const isImage =
      fileType.includes("jpeg") ||
      fileType.includes("jpg") ||
      fileType.includes("png") ||
      fileType.includes("heic") ||
      fileName.endsWith(".heic");

    if (!isImage) {
      setError("Only JPG, JPEG, PNG, HEIC images are supported.");
      return;
    }

    let processedFile = file;

    try {
      // Convert HEIC → JPEG for preview (EXIF still read from original)
      if (fileType.includes("heic") || fileName.endsWith(".heic")) {
        const convertedBlob = await heic2any({
          blob: file,
          toType: "image/jpeg",
        });

        processedFile = new File([convertedBlob], "converted.jpg", {
          type: "image/jpeg",
        });
      }

      // Preview
      setPreview(URL.createObjectURL(processedFile));

      // Extract GPS from ORIGINAL file
      const data = await exifr.parse(file, { gps: true });

      if (data?.latitude && data?.longitude) {
        setGps({
          lat: data.latitude,
          lng: data.longitude,
        });
      } else {
        setError("No GPS metadata found.");
      }
    } catch (err) {
      console.error(err);
      setError("Failed to process image.");
    }
  };

  const copyToClipboard = async () => {
    if (!gps) return;

    const text = `${gps.lat},${gps.lng}`;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);

      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error(err);
      setError("Clipboard copy failed.");
    }
  };

  return (
    <div className="container">
      <div className="card">
        <h1>GPS Extractor 📍</h1>

        <input
          type="file"
          accept=".jpg,.jpeg,.png,.heic,image/*"
          onChange={handleFile}
        />

        {preview && <img src={preview} alt="preview" className="preview" />}

        {gps && (
          <div className="gps-box">
            <p>
              <strong>Latitude:</strong> {gps.lat}
            </p>
            <p>
              <strong>Longitude:</strong> {gps.lng}
            </p>

            <a
              href={`https://maps.google.com?q=${gps.lat},${gps.lng}`}
              target="_blank"
              rel="noreferrer"
            >
              Open in Google Maps
            </a>

            <button className="copy-btn" onClick={copyToClipboard}>
              Copy Coordinates
            </button>

            {copied && <p className="success">Copied!</p>}
          </div>
        )}

        {error && <div className="error">{error}</div>}
      </div>
    </div>
  );
}
