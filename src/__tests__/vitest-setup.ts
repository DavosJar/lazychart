// Mock HTMLCanvasElement getContext for tests
// This is needed because jsdom doesn't implement canvas fully

// Store original createElement
const originalCreateElement = document.createElement.bind(document);

// Override createElement to mock canvas
document.createElement = function (tagName: string): HTMLElement {
  if (tagName.toLowerCase() === 'canvas') {
    const canvas = originalCreateElement('canvas') as HTMLCanvasElement;

    // Create a proper mock context
    const mockContext = {
      canvas,
      font: '',
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      globalAlpha: 1,
      globalCompositeOperation: 'source-over' as GlobalCompositeOperation,
      imageSmoothingEnabled: true,
      imageSmoothingQuality: 'low' as ImageSmoothingQuality,
      textAlign: 'start' as CanvasTextAlign,
      textBaseline: 'alphabetic' as CanvasTextBaseline,
      direction: 'ltr' as CanvasDirection,
      lineCap: 'butt' as CanvasLineCap,
      lineJoin: 'miter' as CanvasLineJoin,
      miterLimit: 10,
      shadowBlur: 0,
      shadowColor: '',
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      filter: 'none',

      // Methods - implement only what's needed
      measureText: (text: string) => {
        return { width: text.length * 8 } as TextMetrics;
      },
      fillText: () => {},
      strokeText: () => {},
      fillRect: () => {},
      strokeRect: () => {},
      clearRect: () => {},
      beginPath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      arc: () => {},
      fill: () => {},
      stroke: () => {},
      save: () => {},
      restore: () => {},
      translate: () => {},
      scale: () => {},
      rotate: () => {},
      drawImage: () => {},
      createLinearGradient: () => ({ addColorStop: () => {} }),
      createPattern: () => null,
      getImageData: () => ({ data: new Uint8ClampedArray() }),
      putImageData: () => {},
      setTransform: () => {},
      resetTransform: () => {},
      clip: () => {},
      isPointInPath: () => false,
      isPointInStroke: () => false,
      createImageData: () => ({ data: new Uint8ClampedArray() }),
      getLineDash: () => [],
      setLineDash: () => {},
    } as unknown as CanvasRenderingContext2D;

    // Mock getContext to return a mock context
    canvas.getContext = function (contextId: "2d" | "bitmaprenderer" | "webgl" | "webgl2" | "webgpu") {
      if (contextId === '2d') {
        return mockContext;
      }
      return null;
    } as HTMLCanvasElement['getContext'];

    return canvas;
  }
  return originalCreateElement(tagName);
};
