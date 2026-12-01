// Before/after photo pairs, in the order the site shows them. The home page shows the
// first three; /our-work shows them all. Files live in public/images.
export type BeforeAfterPair = {
  vehicle: string;
  before: string;
  after: string;
};

export const BEFORE_AFTER: BeforeAfterPair[] = [
  { vehicle: "Kia K5", before: "/images/kia-k5-before.webp", after: "/images/kia-k5-after.webp" },
  { vehicle: "Chevy Silverado", before: "/images/chevy-silverado-before.webp", after: "/images/chevy-silverado-after.webp" },
  { vehicle: "BMW 3 Series (E46)", before: "/images/bmw-e46-before.webp", after: "/images/bmw-e46-after.webp" },
  { vehicle: "Honda Civic Hatchback", before: "/images/honda-civic-before.webp", after: "/images/honda-civic-after.webp" },
  { vehicle: "BMW 3 Series (E90)", before: "/images/bmw-e90-before.webp", after: "/images/bmw-e90-after.webp" },
  { vehicle: "Mercedes-Benz A-Class", before: "/images/mercedes-a-class-before.webp", after: "/images/mercedes-a-class-after.webp" },
];
