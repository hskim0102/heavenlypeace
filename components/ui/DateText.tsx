import { longDate, shortDate } from './date'

export function DateText({ value, format = 'short', className }: { value: string; format?: 'short' | 'day' | 'full'; className?: string }) {
  return (
    <time dateTime={value} className={className}>
      {format === 'short' ? shortDate(value) : longDate(value, format === 'full')}
    </time>
  )
}
