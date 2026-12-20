export interface Point2D {
  x: number;
  y: number;
}

export interface RectLike {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export type Triangle2D = readonly [Point2D, Point2D, Point2D];

/**
 * Computes the submenu aiming corridor ("Safe Triangle") between the pointer's
 * current/entry coordinate and the submenu's two near corners (with optional padding buffer).
 *
 * References:
 * - Ben Kamens (2013), "Breaking down Amazon's mega dropdown" (jQuery-menu-aim)
 * - Accot & Zhai (1997, CHI), "Beyond Fitts' Law: Models for Trajectory-Based HCI Tasks" (Steering Law)
 * - Floating UI safePolygon() / Radix UI / macOS Menu Manager
 */
export function computeSafeTriangle(cursor: Point2D, submenuRect: RectLike, buffer = 10): Triangle2D {
  const opensRight = submenuRect.left >= cursor.x - 4;
  const nearX = opensRight ? submenuRect.left : submenuRect.right;
  const apexX = opensRight ? cursor.x - 4 : cursor.x + 4;
  return [
    { x: apexX, y: cursor.y },
    { x: nearX, y: submenuRect.top - buffer },
    { x: nearX, y: submenuRect.bottom + buffer },
  ];
}

function crossSign(p1: Point2D, p2: Point2D, p3: Point2D): number {
  return (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);
}

/**
 * O(1) barycentric cross-product test: returns true if point `p` lies inside (or on the edge of) triangle `[a, b, c]`.
 */
export function isPointInTriangle(p: Point2D, [a, b, c]: Triangle2D): boolean {
  const d1 = crossSign(p, a, b);
  const d2 = crossSign(p, b, c);
  const d3 = crossSign(p, c, a);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}
