import type { ChurchInfo } from '@/lib/contracts'

export function ContactLine({ church }: { church: ChurchInfo }) {
  if (church.phone) return <p>궁금한 점은 <a className="txt" href={`tel:${church.phone.replace(/[^\d+]/g, '')}`}>{church.phone}</a>로 연락해 주세요.</p>
  if (church.email) return <p>궁금한 점은 <a className="txt" href={`mailto:${church.email}`}>{church.email}</a>로 연락해 주세요.</p>
  return <p className="wait">연락처는 준비 중입니다.</p>
}
