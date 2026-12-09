'use client'

import {useState} from 'react'
import {Image} from 'next-sanity/image'

import {urlForImage} from '@/sanity/lib/utils'
import DateComponent from '@/app/components/Date'
import {AuthorBioDialog} from './AuthorBioDialog'

type Person = {
  _id?: string | null
  slug?: string | null
  firstName: string | null
  lastName: string | null
  designation?: string | null
  picture?: any
  bio?: any
}

type Props = {
  person: Person
  coAuthor?: Person | null
  thirdAuthor?: Person | null
  date?: string
  small?: boolean
  interactive?: boolean
  showDesignation?: boolean
}

// Background/text color pairs for the initials fallback, cycled by position so
// up to 3 avatars shown side by side stay visually distinct from one another.
const INITIALS_PALETTE = [
  'bg-red-100 text-red-700',
  'bg-blue-100 text-blue-700',
  'bg-amber-100 text-amber-700',
]

function getInitials(person: Person): string {
  const first = person.firstName?.charAt(0) ?? ''
  const last = person.lastName?.charAt(0) ?? ''
  return `${first}${last}`.toUpperCase()
}

function hasPersonBio(person: Person | null | undefined, interactive: boolean): boolean {
  return Boolean(interactive && person?.bio && Array.isArray(person.bio) && person.bio.length > 0)
}

export default function Avatar({
  person,
  coAuthor,
  thirdAuthor,
  date,
  small = false,
  interactive = true,
  showDesignation = false,
}: Props) {
  const [openBioIndex, setOpenBioIndex] = useState<number | null>(null)

  const people = [person, coAuthor, thirdAuthor].filter(
    (p): p is Person => Boolean(p?.firstName && p?.lastName)
  )

  if (people.length === 0) return null

  const avatarSize = small ? 'h-12 w-12' : 'h-16 w-16'
  const initialsTextSize = small ? 'text-sm' : 'text-base'

  return (
    <>
      <div className="flex items-center">
        {/* Avatars -- side by side with a small gap, never overlapping, even with 3 people */}
        <div className={`flex flex-shrink-0 ${small ? 'gap-1.5' : 'gap-2'} ${small ? 'mr-3' : 'mr-4'}`}>
          {people.map((p, i) => {
            const imageUrl = p.picture?.asset?._ref
              ? urlForImage(p.picture)
                  ?.height(small ? 112 : 144)
                  .width(small ? 112 : 144)
                  .fit('crop')
                  .url()
              : null
            const personHasBio = hasPersonBio(p, interactive)

            return (
              <button
                key={p._id ?? `${p.firstName}-${p.lastName}-${i}`}
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  if (personHasBio) setOpenBioIndex(i)
                }}
                disabled={!personHasBio}
                className={`relative ${avatarSize} flex-shrink-0 rounded-full ring-2 ring-white ${
                  personHasBio
                    ? 'cursor-pointer hover:z-10 hover:ring-red-500 transition-all duration-200 hover:scale-105'
                    : ''
                }`}
                aria-label={personHasBio ? `View ${p.firstName} ${p.lastName}'s bio` : undefined}
              >
                {imageUrl ? (
                  <Image
                    alt={p.picture?.alt || ''}
                    className="h-full w-full rounded-full object-cover"
                    height={small ? 56 : 72}
                    width={small ? 56 : 72}
                    src={imageUrl as string}
                  />
                ) : (
                  <span
                    className={`flex h-full w-full items-center justify-center rounded-full font-semibold ${initialsTextSize} ${INITIALS_PALETTE[i % INITIALS_PALETTE.length]}`}
                  >
                    {getInitials(p)}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <div className="flex flex-col">
          <div className={`font-semibold ${small ? 'text-sm' : 'text-base'}`}>
            {people.map((p, i) => {
              const personHasBio = hasPersonBio(p, interactive)
              return (
                <span key={p._id ?? `${p.firstName}-${p.lastName}-${i}`}>
                  {i > 0 && (
                    <span className="font-normal text-gray-500">
                      {i === people.length - 1 ? ' and ' : ', '}
                    </span>
                  )}
                  <button
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      if (personHasBio) setOpenBioIndex(i)
                    }}
                    disabled={!personHasBio}
                    className={`${
                      personHasBio ? 'hover:text-red-600 cursor-pointer transition-colors duration-200' : ''
                    }`}
                    aria-label={personHasBio ? `View ${p.firstName} ${p.lastName}'s bio` : undefined}
                  >
                    {p.firstName} {p.lastName}
                  </button>
                </span>
              )
            })}
          </div>
          {showDesignation && people[0]?.designation && (
            <div className={`text-gray-500 ${small ? 'text-xs' : 'text-sm'}`}>{people[0].designation}</div>
          )}
          {date && (
            <div className={`text-gray-500 ${small ? 'text-xs' : 'text-sm'}`}>
              <DateComponent dateString={date} />
            </div>
          )}
        </div>
      </div>

      {people.map((p, i) =>
        hasPersonBio(p, interactive) ? (
          <AuthorBioDialog
            key={p._id ?? `${p.firstName}-${p.lastName}-${i}`}
            isOpen={openBioIndex === i}
            onClose={() => setOpenBioIndex(null)}
            person={p}
            authorSlug={p.slug ?? undefined}
          />
        ) : null
      )}
    </>
  )
}
