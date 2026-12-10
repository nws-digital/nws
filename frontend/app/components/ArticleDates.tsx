import {parseISO} from 'date-fns'

interface ArticleDatesProps {
  date: string
  lastPublishedDate?: string
  className?: string
}

// Always shows absolute dates (IST) -- no "x days/hours ago" relative time,
// anywhere on the site.
export function ArticleDates({date, lastPublishedDate, className = ''}: ArticleDatesProps) {
  const lastPublished = lastPublishedDate ? parseISO(lastPublishedDate) : null

  // Check if article was re-published (dates are different)
  const wasRepublished = lastPublished && date !== lastPublishedDate

  const formatDate = (dateObj: Date) => {
    const istFormatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })

    const formattedDate = istFormatter.format(dateObj).replace(' at ', ' ')
    return `${formattedDate} IST`
  }

  return (
    <div className={`text-sm text-gray-600 ${className}`}>
      {wasRepublished && (
        <div className="mt-1">
          <span className="font-medium italic">Last Edited on</span>{' '}
          <time className="italic" dateTime={lastPublishedDate}>
            {formatDate(lastPublished!)}
          </time>
        </div>
      )}
    </div>
  )
}
