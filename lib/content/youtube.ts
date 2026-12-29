const ID = /^[A-Za-z0-9_-]{11}$/

/** 유튜브 주소에서 영상 번호만 꺼낸다. 유튜브 주소가 아니면 null. */
export function youtubeId(input: string): string | null {
  let url: URL
  try {
    url = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`)
  } catch {
    return null
  }
  const host = url.hostname.replace(/^(www|m|music)\./, '')
  const parts = url.pathname.split('/').filter(Boolean)
  let id: string | null | undefined = null
  if (host === 'youtu.be') id = parts[0]
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = parts[0] === 'watch' ? url.searchParams.get('v') : ['shorts', 'embed', 'live'].includes(parts[0] ?? '') ? parts[1] : null
  }
  return id && ID.test(id) ? id : null
}

export const youtubeUrl = (id: string | null): string => (id ? `https://youtu.be/${id}` : '')
