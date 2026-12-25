export interface StyleInfo {
  id: string;
  name: string;
  from: string;
}

/** The order matters: public/styles/stats.bin holds one block of numbers per style in this order. */
export const STYLES: StyleInfo[] = [
  { id: "warli", name: "Warli", from: "White figures on a mud wall, Maharashtra" },
  { id: "madhubani", name: "Madhubani", from: "Fish and flowers with bold outlines, Bihar" },
  { id: "pattachitra", name: "Pattachitra", from: "Red scroll painting, Odisha" },
  { id: "bandhani", name: "Bandhani", from: "Tie-dye dots, Gujarat and Rajasthan" },
  { id: "block-print", name: "Block print", from: "Stamped cotton, Rajasthan" },
  { id: "marigold", name: "Marigold", from: "Thick strokes in festival orange" },
  { id: "monsoon", name: "Monsoon", from: "Swirling rain-blue strokes" },
  { id: "ink-hills", name: "Ink hills", from: "Black ink washes of the ghats in rain" },
];

export const SAMPLES = [
  { id: "cat", name: "Cat", src: "/samples/cat.jpg" },
  { id: "coffee", name: "Coffee", src: "/samples/coffee.jpg" },
];
