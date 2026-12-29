export type Search = Promise<Record<string, string | string[] | undefined>>
/** 같은 이름이 여러 번 온 주소는 무시한다 */
export const str = (v: string | string[] | undefined) => (typeof v === 'string' ? v : undefined)
