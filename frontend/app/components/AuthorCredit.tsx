import {urlForImage} from '@/sanity/lib/utils'

// Shared "author credit" strip used on every NWS Originals card:
//   [avatar] By <Name>, <Country>
// and, when a story has a co-author and/or a third author, each person side
// by side (never overlapping) with their own avatar:
//   [avatar][avatar][avatar] By <Name 1>, <Country 1>, <Name 2>, <Country 2> and <Name 3>, <Country 3>
//
// Rendered only for category === 'osint-exclusive' (displayed as "NWS Originals").

export interface AuthorCreditPerson {
  firstName?: string
  lastName?: string
  country?: string | null
  picture?: any
}

interface AuthorCreditProps {
  author?: AuthorCreditPerson | null
  coAuthor?: AuthorCreditPerson | null
  thirdAuthor?: AuthorCreditPerson | null
  category?: string
  /** Avatar diameter in px. Defaults to 20 (compact cards); use 28+ on bigger cards. */
  avatarSize?: number
  className?: string
}

function fullName(p?: AuthorCreditPerson | null): string | null {
  if (!p?.firstName || !p?.lastName) return null
  return `${p.firstName} ${p.lastName}`
}

function initials(p: AuthorCreditPerson): string {
  const first = p.firstName?.charAt(0) ?? ''
  const last = p.lastName?.charAt(0) ?? ''
  return `${first}${last}`.toUpperCase()
}

/** True when there's at least one named author/co-author to credit on this NWS Original. */
export function hasAuthorCredit(
  author?: AuthorCreditPerson | null,
  coAuthor?: AuthorCreditPerson | null,
  category?: string,
  thirdAuthor?: AuthorCreditPerson | null
): boolean {
  if (category !== 'osint-exclusive') return false
  return Boolean(fullName(author) || fullName(coAuthor) || fullName(thirdAuthor))
}

function avatarUrl(p: AuthorCreditPerson, size: number): string | null {
  if (!p.picture) return null
  return urlForImage(p.picture)?.width(size * 2).height(size * 2).fit('crop').url() || null
}

export function AuthorCredit({
  author,
  coAuthor,
  thirdAuthor,
  category,
  avatarSize = 20,
  className = '',
}: AuthorCreditProps) {
  // Only NWS Originals stories carry a byline credit.
  if (category !== 'osint-exclusive') return null

  const people = [
    author && fullName(author) ? {...author, name: fullName(author)!} : null,
    coAuthor && fullName(coAuthor) ? {...coAuthor, name: fullName(coAuthor)!} : null,
    thirdAuthor && fullName(thirdAuthor) ? {...thirdAuthor, name: fullName(thirdAuthor)!} : null,
  ].filter((p): p is AuthorCreditPerson & {name: string} => p !== null)

  if (people.length === 0) return null

  return (
    <div className={`flex items-center gap-1.5 min-w-0 ${className}`}>
      {/* Avatar(s) -- side by side with a small gap, never overlapping */}
      <div className="flex flex-shrink-0 gap-1">
        {people.map((p, i) => {
          const url = avatarUrl(p, avatarSize)
          return url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={i}
              src={url}
              alt={p.name}
              width={avatarSize}
              height={avatarSize}
              className="rounded-full border border-white object-cover ring-1 ring-gray-100"
              style={{width: avatarSize, height: avatarSize}}
            />
          ) : (
            <div
              key={i}
              className="flex items-center justify-center rounded-full border border-white bg-gray-200 text-gray-500 ring-1 ring-gray-100"
              style={{width: avatarSize, height: avatarSize, fontSize: avatarSize * 0.4}}
            >
              {initials(p)}
            </div>
          )
        })}
      </div>

      {/* Name(s) + country, in "pic, name, country" reading order */}
      <span className="truncate text-inherit">
        By{' '}
        {people.map((p, i) => (
          <span key={i}>
            {p.name}
            {p.country ? `, ${p.country}` : ''}
            {i < people.length - 1 ? (i === people.length - 2 ? ' and ' : ', ') : ''}
          </span>
        ))}
      </span>
    </div>
  )
}
