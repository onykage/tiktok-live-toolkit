export function overlayAlertAction(overlayNs) {
  return (config, envelope) => {
    if (!overlayNs) return;
    const target = config.overlayToken
      ? `overlay:${config.overlayToken}`
      : null;

    const payload = {
      type: "alert",
      event: envelope.type,
      data: envelope.data,
      config: {
        template: config.template ?? "default",
        duration: config.duration ?? 5000,
        sound: config.sound ?? null,
        animation: config.animation ?? "fadeIn",
      },
    };

    if (target) {
      overlayNs.to(target).emit("alert", payload);
    } else {
      overlayNs.emit("alert", payload);
    }
  };
}
