// The browser says once, soon after the page has loaded, that the page can be installed. It is kept for the button.
let offer = null;
const listeners = new Set();
const tell = () => listeners.forEach((listener) => listener());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    offer = event;
    tell();
  });
  window.addEventListener("appinstalled", () => {
    offer = null;
    tell();
  });
}

export const watchOffer = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const currentOffer = () => offer;
export async function install() {
  const present = offer;
  offer = null; // it can be shown only once
  await present?.prompt();
  tell();
}
