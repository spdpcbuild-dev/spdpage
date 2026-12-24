// How much an element is enlarged by the scale of the page. Positions of the pointer and of boxes come in pixels
// of the screen; sizes written in styles are enlarged again, so they have to be divided by this.
export const zoomOf = (element) => element?.currentCSSZoom || 1;
