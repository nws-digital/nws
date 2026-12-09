'use client'

import {useState} from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {formatDistanceToNow} from 'date-fns'
import {motion} from 'framer-motion'
import {urlForImage, withDefinedSlug} from '@/sanity/lib/utils'
import {loadMoreArticles, loadMoreHandpickedArticles} from '@/app/actions/articles'
import {categoryToUrlSlug} from '@/sanity/lib/cleanCategorySlug'
import {Breadcrumb} from '@/app/components/Breadcrumb'
import {AuthorCredit, hasAuthorCredit, type AuthorCreditPerson} from '@/app/components/AuthorCredit'

interface Article {
  _id: string
  title: string
  slug: {current: string}
  excerpt?: string | null
  contentPreview?: string
  date: string
  category?: string
  coverImage?: any
  author?: AuthorCreditPerson | null
  coAuthor?: AuthorCreditPerson | null
  thirdAuthor?: AuthorCreditPerson | null
}

interface CategoryArticlesListProps {
  initialArticles: Article[]
  category?: string
  categorySlug?: string
  // The Hand-Picked page lists articles across all categories, so each card
  // links to and is labelled with its own category.
  handpicked?: boolean
  totalCount: number
}

const categoryLabels: Record<string, string> = {
  'world-exclusive': 'World',
  'india-exclusive': 'India',
  'osint-exclusive': 'NWS Originals',
  'commentary': 'Commentary',
}

export function CategoryArticlesList({
  initialArticles,
  category,
  categorySlug,
  handpicked = false,
  totalCount,
}: CategoryArticlesListProps) {
  const [articles, setArticles] = useState<Article[]>(initialArticles)
  const [loading, setLoading] = useState(false)
  const [offset, setOffset] = useState(12)

  const hasMore = articles.length < totalCount

  const loadMore = async () => {
    setLoading(true)
    try {
      const newArticles = handpicked
        ? await loadMoreHandpickedArticles(offset, offset + 12)
        : await loadMoreArticles(category!, offset, offset + 12)

      setArticles([...articles, ...withDefinedSlug(newArticles)])
      setOffset(offset + 12)
    } catch (error) {
      console.error('Error loading more articles:', error)
    } finally {
      setLoading(false)
    }
  }

  const categoryLabel = handpicked ? 'Hand-Picked' : categoryLabels[category!] || category!

  const itemVariants = {
    hidden: {opacity: 0, y: 20},
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
      },
    },
  }

  return (
    <div className="max-w-[1366px] mx-auto px-4 py-8">
      {/* Breadcrumb Navigation */}
      <Breadcrumb items={[{label: 'Home', href: '/'}, {label: categoryLabel}]} />

      {/* Articles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
        {articles.map((article) => {
          const timeAgo = formatDistanceToNow(new Date(article.date), {
            addSuffix: true,
          })
          const coverBuilder = article.coverImage ? urlForImage(article.coverImage) : null
          const coverImageUrl = coverBuilder?.width(600).height(400).fit('crop').url()

          return (
            <motion.div
              key={article._id}
              variants={itemVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{once: true, amount: 0.2}}
              className="h-full"
              whileHover={{
                y: -8,
                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
              }}
              transition={{type: 'spring', stiffness: 300}}
            >
              <Link
                href={`/${handpicked ? categoryToUrlSlug(article.category || '') : categorySlug}/${article.slug.current}`}
                className="group flex flex-col bg-white rounded-lg overflow-hidden h-full border border-gray-200"
              >
                {/* Cover Image */}
                {coverImageUrl ? (
                  <div className="relative w-full h-48 bg-gray-200">
                    <Image
                      src={coverImageUrl}
                      alt={article.title || 'Article image'}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                ) : (
                  <div className="w-full h-48 bg-gray-200 flex items-center justify-center">
                    <span className="text-gray-400 text-sm">No image</span>
                  </div>
                )}

                {/* Content */}
                <div className="flex flex-col flex-1 p-6">
                  {/* Headline */}
                  <h3 className="text-lg font-bold text-black mb-3 group-hover:text-red-600 transition-colors line-clamp-2">
                    {article.title}
                  </h3>

                  {/* Summary/Excerpt */}
                  <p className="text-gray-600 text-sm line-clamp-3 mb-4">
                    {article.excerpt || article.contentPreview || 'No preview available...'}
                    {(article.excerpt || article.contentPreview) && '...'}
                  </p>

                  {/* Author credit (NWS Originals only) */}
                  {hasAuthorCredit(article.author, article.coAuthor, article.category, article.thirdAuthor) && (
                    <AuthorCredit
                      author={article.author}
                      coAuthor={article.coAuthor}
                      thirdAuthor={article.thirdAuthor}
                      category={article.category}
                      avatarSize={20}
                      className="text-gray-500 text-xs font-medium mb-3"
                    />
                  )}

                  {/* Time at bottom */}
                  <div className="flex items-center justify-between text-xs mt-auto pt-4 border-t border-gray-100">
                    <span className="text-gray-400">{timeAgo}</span>
                    {handpicked && (
                      <span className="text-red-600 font-semibold uppercase">
                        {categoryLabels[article.category || ''] || article.category}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            </motion.div>
          )
        })}
      </div>

      {/* Load More Button */}
      {hasMore && (
        <div className="flex justify-center">
          <button
            onClick={loadMore}
            disabled={loading}
            className="px-8 py-3 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {loading ? 'Loading...' : 'Load More'}
          </button>
        </div>
      )}

      {/* No more articles message */}
      {!hasMore && articles.length > 0 && (
        <div className="text-center text-gray-500 text-sm">No more articles to load</div>
      )}

      {/* No articles at all */}
      {articles.length === 0 && (
        <div className="text-center text-gray-500 py-12">
          <p className="text-xl">{handpicked ? 'No hand-picked articles yet.' : 'No articles found in this category yet.'}</p>
        </div>
      )}
    </div>
  )
}
