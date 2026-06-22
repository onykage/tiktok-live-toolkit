export function ttsAction(overlayNs) {
  return (config, envelope) => {
    if (!overlayNs) return;

    const payload = {
      type: "tts",
      text: config.text ?? config.message ?? "",
      voice: config.voice ?? "default",
      rate: config.rate ?? 1.0,
      volume: config.volume ?? 0.8,
      lang: config.lang ?? "en-US",
    };

    if (config.overlayToken) {
      overlayNs.to(`overlay:${config.overlayToken}`).emit("tts", payload);
    } else {
      overlayNs.emit("tts", payload);
    }
  };
}
