import type {Metadata} from 'next'
import {notFound, permanentRedirect} from 'next/navigation'
import {type PortableTextBlock} from 'next-sanity'
import {Suspense} from 'react'
import Avatar from '@/app/components/Avatar'
import ArticleAuthors from '@/app/components/ArticleAuthors'
import CoverImage from '@/app/components/CoverImage'
import PortableText from '@/app/components/PortableText'
import {Breadcrumb} from '@/app/components/Breadcrumb'
import {LatestArticlesSidebar} from '@/app/components/LatestArticlesSidebar'
import {ArticleDates} from '@/app/components/ArticleDates'
import {ShareArticle} from '@/app/components/ShareArticle'
import {sanityFetch} from '@/sanity/lib/live'
import {postQuery, allPostsQuery} from '@/sanity/lib/queries'
import {resolveOpenGraphImage} from '@/sanity/lib/utils'
import {categoryToUrlSlug, urlSlugToCategory} from '@/sanity/lib/cleanCategorySlug'
import * as demo from '@/sanity/lib/demo'

type Props = {
  params: Promise<{
    category: string
    slug: string
  }>
}

type ArticleAuthor = {
  _id?: string | null
  slug?: string | null
  firstName?: string | null
  lastName?: string | null
  designation?: string | null
  picture?: any
  bio?: any
}

type ArticlePost = {
  _id?: string
  _updatedAt?: string
  title?: string
  slug?: string
  excerpt?: string
  coverImage?: any
  date?: string
  lastPublishedDate?: string
  category?: string
  content?: PortableTextBlock[]
  author?: ArticleAuthor | null
  coAuthor?: ArticleAuthor | null
  thirdAuthor?: ArticleAuthor | null
}

// URL segment values (short form) -- the underlying Sanity `category` field is unchanged.
const validCategories = ['world', 'india', 'nws-originals', 'commentary']

const categoryLabels: Record<string, string> = {
  world: 'World',
  india: 'India',
  'nws-originals': 'NWS Originals',
  commentary: 'Commentary',
}

function getMetadataBaseForArticle() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL
  if (configured) {
    const normalized = configured.startsWith('http') ? configured : `https://${configured}`
    try {
      return new URL(normalized)
    } catch {
      return undefined
    }
  }
  return process.env.NODE_ENV === 'development' ? new URL('http://localhost:3000') : undefined
}
/**
 * Revalidate the page every 5 minutes to get fresh content
 */
export const revalidate = 300

// Enable dynamic params in case a new article is published
export const dynamicParams = true

/**
 * Generate static params for all articles
 */
export async function generateStaticParams() {
  const {data} = await sanityFetch({
    query: allPostsQuery,
    perspective: 'published',
    stega: false,
  })
  
  const params = (data || [])
    .filter((post: any) => post.category && validCategories.includes(categoryToUrlSlug(post.category)))
    .map((post: any) => ({
      category: categoryToUrlSlug(post.category),
      slug: post.slug,
    }))

  return params
}

/**
 * Generate metadata for the page.
 */
export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  const postResponse = await sanityFetch({
    query: postQuery,
    params: {slug: params.slug},
    stega: false,
  })
  const post = postResponse.data as ArticlePost | null
  const ogImage = resolveOpenGraphImage(post?.coverImage)
  const fallbackImage = {
    url: '/images/tile-1-black.png',
    alt: post?.title || 'NWS',
    width: 1200,
    height: 630,
  }
  const images = ogImage ? [ogImage] : [fallbackImage]
  const canonicalPath = `/${params.category}/${params.slug}`

  return {
    metadataBase: getMetadataBaseForArticle(),
    authors:
      post?.author?.firstName && post?.author?.lastName
        ? [{name: `${post.author.firstName ?? ''} ${post.author.lastName ?? ''}`.trim()}]
        : [],
    title: post?.title,
    description: post?.excerpt,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: 'article',
      url: canonicalPath,
      title: post?.title,
      description: post?.excerpt,
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title: post?.title,
      description: post?.excerpt,
      images,
    },
  } satisfies Metadata
}

export default async function ArticlePage(props: Props) {
  const params = await props.params
  
  // Validate category
  if (!validCategories.includes(params.category)) {
    notFound()
  }

  const [{data: postResponse}] = await Promise.all([
    sanityFetch({query: postQuery, params: {slug: params.slug}}),
  ])
  const post = postResponse as ArticlePost | null

  if (!post?._id) {
    return notFound()
  }

  // Normalize and compare categories (trim whitespace and invisible characters).
  // params.category is the short URL slug (e.g. "world"); map it back to the
  // full Sanity category value (e.g. "world-exclusive") before comparing.
  const normalizedPostCategory = post.category?.trim().replace(/[\u200B-\u200D\uFEFF]/g, '')
  const normalizedParamsCategory = urlSlugToCategory(params.category)

  // The article exists but under a different category (e.g. it was moved to NWS
  // Originals) -- send old links to its current URL instead of a 404.
  if (normalizedPostCategory !== normalizedParamsCategory) {
    if (normalizedPostCategory) {
      permanentRedirect(`/${categoryToUrlSlug(normalizedPostCategory)}/${params.slug}`)
    }
    notFound()
  }

  const categoryLabel = categoryLabels[params.category] || params.category

  const authorForAvatar = post.author
    ? {
        _id: post.author._id ?? null,
        slug: post.author.slug ?? null,
        firstName: post.author.firstName ?? null,
        lastName: post.author.lastName ?? null,
        designation: post.author.designation ?? null,
        picture: post.author.picture,
        bio: post.author.bio,
      }
    : null

  const coAuthorForAvatar = post.coAuthor
    ? {
        _id: post.coAuthor._id ?? null,
        slug: post.coAuthor.slug ?? null,
        firstName: post.coAuthor.firstName ?? null,
        lastName: post.coAuthor.lastName ?? null,
        designation: post.coAuthor.designation ?? null,
        picture: post.coAuthor.picture,
        bio: post.coAuthor.bio,
      }
    : null

  const thirdAuthorForAvatar = post.thirdAuthor
    ? {
        _id: post.thirdAuthor._id ?? null,
        slug: post.thirdAuthor.slug ?? null,
        firstName: post.thirdAuthor.firstName ?? null,
        lastName: post.thirdAuthor.lastName ?? null,
        designation: post.thirdAuthor.designation ?? null,
        picture: post.thirdAuthor.picture,
        bio: post.thirdAuthor.bio,
      }
    : null

  // Format slug for display (remove hyphens, capitalize)
  const articleSlug =
    post.slug?.replace(/-/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()) || 'Article'

  return (
    <>
      <div>
        <div className="max-w-[1366px] mx-auto px-4 py-8">
          {/* Breadcrumb Navigation */}
          <Breadcrumb
            items={[
              {label: 'Home', href: '/'},
              {
                label: categoryLabel,
                href: `/${params.category}`,
              },
              // {label: articleSlug},
            ]}
          />

          {/* Grid Layout: Article (3/4) + Sidebar (1/4) */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Main Article - 3/4 width */}
            <div className="lg:col-span-3">
              <div className="pb-2 mb-2 border-b border-gray-100">
                <div className="flex flex-col gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-black sm:text-2xl lg:text-3xl">
                    {post.title}
                  </h1>
                  {post.excerpt && (
                    <p className="text-gray-600 text-base leading-relaxed">
                      {post.excerpt}
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-between gap-4 mt-3">
                  {/* Author - Left Side */}
                  {authorForAvatar?.firstName && authorForAvatar?.lastName && (
                    <Avatar
                      person={authorForAvatar}
                      coAuthor={coAuthorForAvatar}
                      thirdAuthor={thirdAuthorForAvatar}
                      date={post.date}
                      small
                      interactive={false}
                    />
                  )}
                  {/* Share Button - Right Side */}
                  <ShareArticle 
                    title={post.title || 'Article'} 
                    url={`/${params.category}/${params.slug}`}
                  />
                </div>
              </div>
              <article className="gap-1 grid w-full overflow-hidden">
                <div className="">{post?.coverImage && <CoverImage image={post.coverImage} priority />}</div>
                {Array.isArray(post.content) && post.content.length > 0 && (
                  <PortableText className="" value={post.content as PortableTextBlock[]} />
                )}
              </article>

              <div className="flex flex-col gap-3 mt-3 top-8 pt-8">
                {post.date && (
                  <ArticleDates
                    date={post.date}
                    lastPublishedDate={post.lastPublishedDate}
                  />
                )}
              </div>

              <ArticleAuthors author={authorForAvatar} coAuthor={coAuthorForAvatar} thirdAuthor={thirdAuthorForAvatar} />
            </div>

            <div className="hidden lg:block lg:col-span-1">
              <div className="sticky top-36">
                <p className="text-xl font-bold">Latest on NWS</p>
                <div className="w-7 h-1 bg-red-500 mb-6" />
                <LatestArticlesSidebar currentArticleId={post._id} />
              </div>
            </div>
          </div>

          {/* Mobile Latest Articles - Below article content */}
          <div className="lg:hidden mt-12 pt-8 border-t border-gray-200">
            <p className="text-xl font-bold">Latest on NWS</p>
            <div className="w-7 h-1 bg-red-500 mb-6" />
            <LatestArticlesSidebar currentArticleId={post._id} />
          </div>
        </div>
      </div>
    </>
  )
}
