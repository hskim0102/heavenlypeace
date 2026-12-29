/** 하늘 사진. scripts/render-sky.mjs로 만든다. */
export function Sky({ scene, eager }: { scene: 'day' | 'dusk'; eager?: boolean }) {
  const src = (size: string, type: string) => `/sky/${scene}-${size}.${type}`
  return (
    <picture className="sky">
      <source media="(max-width: 767px)" type="image/avif" srcSet={src('sm', 'avif')} />
      <source media="(max-width: 767px)" type="image/webp" srcSet={src('sm', 'webp')} />
      <source type="image/avif" srcSet={src('lg', 'avif')} />
      <img src={src('lg', 'webp')} alt="" width={2560} height={scene === 'day' ? 1600 : 1440} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} decoding="async" />
    </picture>
  )
}
