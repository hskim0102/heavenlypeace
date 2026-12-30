import type { Scene } from './scenes'

/** 하늘 사진. scripts/render-sky.mjs로 만든다. tall은 세로로 긴 칸에 쓴다. */
export function Sky({ scene, eager, tall }: { scene: Scene; eager?: boolean; tall?: boolean }) {
  const src = (size: string, type: string) => `/sky/${scene}-${size}.${type}`
  const big = tall ? 'sm' : 'lg'
  return (
    <picture className="sky">
      {!tall && <source media="(max-width: 767px)" type="image/avif" srcSet={src('sm', 'avif')} />}
      {!tall && <source media="(max-width: 767px)" type="image/webp" srcSet={src('sm', 'webp')} />}
      <source type="image/avif" srcSet={src(big, 'avif')} />
      <img src={src(big, 'webp')} alt="" loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} decoding="async" />
    </picture>
  )
}
