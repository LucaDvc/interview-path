const PIXELS: [number, number, string][] = [
  [1, 5, 'var(--c-code)'], [1, 6, 'var(--c-code)'],
  [3, 3, 'var(--c-design)'], [3, 4, 'var(--c-design)'], [3, 5, 'var(--c-design)'], [3, 6, 'var(--c-design)'],
  [5, 1, 'var(--c-rotating)'], [5, 2, 'var(--c-rotating)'], [5, 3, 'var(--c-rotating)'], [5, 4, 'var(--c-rotating)'], [5, 5, 'var(--c-rotating)'], [5, 6, 'var(--c-rotating)'],
  [2, 5, 'var(--c-code)'], [2, 6, 'var(--c-code)'],
  [4, 3, 'var(--c-design)'], [4, 4, 'var(--c-design)'], [4, 5, 'var(--c-design)'], [4, 6, 'var(--c-design)'],
  [6, 1, 'var(--c-rotating)'], [6, 2, 'var(--c-rotating)'], [6, 3, 'var(--c-rotating)'], [6, 4, 'var(--c-rotating)'], [6, 5, 'var(--c-rotating)'], [6, 6, 'var(--c-rotating)'],
]

/** The app's mark: three rising pixel bars in the session colours. */
export function PixelMark() {
  return (
    <svg className="pixel-mark" viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="0" y="0" width="8" height="8" fill="var(--panel-2)" />
      {PIXELS.map(([x, y, fill]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={fill} />
      ))}
    </svg>
  )
}
