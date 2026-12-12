import { useState, useRef, useEffect } from "react";
import { Camera, ImagePlus, LoaderCircle } from "lucide-react";
import type { Asset } from "./model";

export default function Photo({
  cloud,
  provider,
  call,
  apply,
}: {
  cloud: boolean;
  provider: string;
  call: (path: string, form: FormData) => Promise<any>;
  apply: (fields: Partial<Asset>, previous: Partial<Asset>) => void;
}) {
  const [message, setMessage] = useState(""),
    [reading, setReading] = useState(false),
    [preview, setPreview] = useState("");
  const previous = useRef<Partial<Asset>>({});
  const input = useRef<HTMLInputElement>(null),
    camera = useRef<HTMLInputElement>(null),
    current = useRef(0);
  useEffect(
    () => () => {
      current.current++;
    },
    [],
  );
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  async function read(file?: File) {
    if (!file) return;
    if (
      file.size > 5000000 ||
      !["image/png", "image/jpeg", "image/webp"].includes(file.type)
    ) {
      setMessage("Choose a PNG, JPEG or WebP up to 5 MB.");
      return;
    }
    const id = ++current.current;
    setReading(true);
    setPreview(URL.createObjectURL(file));
    setMessage("Reading image…");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("belonging", "true");
      if (cloud) form.append("cloud", "true");
      const result = await call("extract", form);
      if (current.current !== id) return;
      apply(result.fields, previous.current);
      previous.current = result.fields;
      setMessage(
        Object.keys(result.fields).length
          ? result.mode + " · Check the suggestions below."
          : "No clear match. Try a close-up of the label or enter the details below.",
      );
    } catch (e: any) {
      if (current.current === id) setMessage(e.message || "Try another image.");
    } finally {
      if (current.current === id) setReading(false);
    }
  }
  return (
    <div className="photoBox">
      <div className="actions">
        {preview && <img src={preview} alt="Selected image" />}
        <div className="grow">
          <b>Fill from an image</b>
          <small>Use a product photo, label or subscription screenshot.</small>
        </div>
      </div>
      <div className="actions">
        <button
          type="button"
          className="primary"
          disabled={reading}
          onClick={() => input.current?.click()}
        >
          {reading ? <LoaderCircle className="animate-spin" /> : <ImagePlus />}
          Upload image
        </button>
        <button
          type="button"
          className="light"
          disabled={reading}
          onClick={() => camera.current?.click()}
        >
          <Camera />
          Take photo
        </button>
      </div>
      {[input, camera].map((ref, i) => (
        <input
          hidden
          key={i}
          ref={ref}
          aria-label={i ? "Camera image" : "Belonging image"}
          type="file"
          capture={i ? "environment" : undefined}
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            read(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      ))}
      <small>
        {cloud ? "Sent to " + provider : "Processed on the Before server"} ·
        Image isn’t saved. Crop out personal details.
      </small>
      {!cloud && (
        <button
          type="button"
          className="link"
          disabled={reading}
          onClick={async () => {
            try {
              const response = await fetch("/subscription.png");
              if (!response.ok) throw Error();
              await read(
                new File([await response.blob()], "subscription.png", {
                  type: "image/png",
                }),
              );
            } catch {
              setMessage("Sample unavailable. Upload an image instead.");
            }
          }}
        >
          Try a sample subscription
        </button>
      )}
      {message && <div role="status">{message}</div>}
    </div>
  );
}
