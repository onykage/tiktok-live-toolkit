export function playSoundAction(overlayNs) {
  return (config, envelope) => {
    if (!overlayNs) return;

    const payload = {
      type: "sound",
      sound: config.sound ?? config.url,
      volume: config.volume ?? 0.8,
    };

    if (config.overlayToken) {
      overlayNs.to(`overlay:${config.overlayToken}`).emit("sound", payload);
    } else {
      overlayNs.emit("sound", payload);
    }
  };
}
