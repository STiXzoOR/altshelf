import Image from 'next/image'
import { useFormatter, useTranslations } from 'next-intl'
import { ArrowUpRight01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import { BackLink } from '@/components/storefront/back-link'
import { GetButton } from '@/components/storefront/get-flow'
import { IntentLink } from '@/components/storefront/intent-link'
import { Lockup } from '@/components/storefront/lockup'
import { PAGE_TITLE_TOP } from '@/components/storefront/page-title'
import { SectionHeader } from '@/components/storefront/section-header'
import { Sensitive } from '@/components/storefront/sensitive'
import { SourceIcon } from '@/components/storefront/source-icon'
import type { HubNewsItem, HubStory } from '@/data/hub-types'
import { isOptimisableImage } from '@/lib/image-hosts'
import { tintStyle } from '@/lib/tint'
import { NewsIcon } from '@/modules/hub/news-tile'
import { calmSource, storyHref, toNewsView } from '@/modules/hub/news-view'
import { labelWordsOf } from '@/modules/shell/labels'
import { appTarget } from '@/modules/storefront/get-links'

/** The page's own address when it is a web page, for a link a publisher wrote. A store's link is what Get is for. */
function webPageOf(url: string | undefined): string | undefined {
  return url !== undefined && URL.canParse(url) && /^https?:$/.test(new URL(url).protocol) ? url : undefined
}

interface PictureProps {
  src: string
  tint: string | undefined
  isSensitive: boolean
  revealLabel: string
}

/**
 * The whole picture, in room it has from the start, so the words under it never move.
 *
 * No feed says what shape a picture has and nothing measures it, so the room is that of the most common one, a square, up
 * to a height that leaves the title and the words on a desktop's screen. What the picture leaves of it is the item's
 * colour.
 */
function Picture(props: PictureProps) {
  const image = (
    <Image
      data-slot='story-image'
      src={props.src}
      alt=''
      fill
      sizes='(min-width: 940px) 860px, 92vw'
      priority
      unoptimized={!isOptimisableImage(props.src)}
      suppressHydrationWarning
      className='object-contain'
    />
  )

  return (
    <div
      data-slot='story-picture'
      style={tintStyle(props.tint)}
      // A picture that failed leaves the words, and no empty frame.
      className='relative aspect-square max-h-140 w-full overflow-hidden rounded-4xl bg-tint text-white shadow-[0_4px_14px_oklch(0_0_0/0.07)] ring-1 ring-foreground/5 phone:rounded-3xl has-data-broken:hidden dark:shadow-[0_4px_14px_oklch(0_0_0/0.4)] [&_[data-slot=sensitive-content]]:size-full'
    >
      {props.isSensitive ? (
        <Sensitive revealLabel={props.revealLabel} labelled className='absolute inset-0'>
          {image}
        </Sensitive>
      ) : (
        image
      )}
    </div>
  )
}

interface MoreProps {
  item: HubNewsItem
}

/**
 * Another item as a row, with its picture, or the tile that its card has without one. A mature picture is left out: 84
 * pixels are no room to ask for it.
 */
function MoreRow(props: MoreProps) {
  const item = props.item

  return (
    <IntentLink
      href={storyHref(item.sourceSlug, item.id)}
      className='group/row flex min-h-14 items-center gap-3.5 rounded-xs py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring'
    >
      <span
        data-slot='story-row-tile'
        style={tintStyle(item.tint)}
        className='relative grid h-14 w-21 shrink-0 place-items-center overflow-hidden rounded-xl bg-tint'
      >
        {item.imageUrl === undefined || item.sensitive === true ? (
          <span className='size-9 [&_[data-slot$=-icon-fallback]]:text-base!'>
            <NewsIcon item={item} source={item.source} listing={item.listing} />
          </span>
        ) : (
          <Image
            data-slot='story-row-image'
            src={item.imageUrl}
            alt=''
            fill
            sizes='84px'
            unoptimized={!isOptimisableImage(item.imageUrl)}
            suppressHydrationWarning
            className='object-cover data-broken:invisible'
          />
        )}
      </span>
      <span className='min-w-0'>
        <span dir='auto' className='line-clamp-2 text-title-3 font-semibold break-words group-hover/row:underline'>
          {item.title}
        </span>
        <span className='block truncate text-callout text-muted-foreground'>{item.sourceName}</span>
      </span>
    </IntentLink>
  )
}

/**
 * One item of the news (redesign, approved 2026-12-23): the way back, the day, the title, who published it, its
 * whole picture, its words, the app it is about with its Get, and more news.
 *
 * Every word of it is the publisher's and is never translated. Where they linked a page of their own, the words end with
 * the way to it.
 */
interface StoryProps {
  item: HubStory
  more: readonly HubNewsItem[]
  /** When the catalogue was last indexed, which says what is pinned. */
  now: Date | null
}

export function Story(props: StoryProps) {
  const t = useTranslations('hub')
  const source = useTranslations('source')
  const labels = useTranslations('labels')
  const notices = useTranslations('notices')
  const format = useFormatter()
  const item = props.item
  const view = toNewsView(format, item, { pinned: source('newsPinned'), now: props.now })
  const page = webPageOf(item.url)

  return (
    <article className='mx-auto max-w-(--measure) px-(--gutter) pb-8'>
      <div className={cn('grid max-w-215 grid-cols-1 gap-8 desktop:gap-10', PAGE_TITLE_TOP)}>
        <header className='grid justify-items-start gap-3'>
          <BackLink
            href='/news'
            label={t('news')}
            isNamed
            className='-ms-1.5 inline-flex min-h-11 items-center gap-1 rounded-xs text-body font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring'
          />
          {view.dateLabel === '' ? null : (
            <p className='text-callout font-semibold tracking-[0.02em] text-muted-foreground uppercase'>
              {view.dateLabel}
            </p>
          )}
          <h1
            dir='auto'
            // The publisher's words, in a language nobody named.
            lang=''
            className='max-w-full text-4xl/[1.1] font-bold tracking-tight text-balance break-words phone:text-large-title'
          >
            {item.title}
          </h1>
          <IntentLink
            href={`/sources/${item.sourceSlug}`}
            className='flex min-h-11 items-center gap-2.5 rounded-xs text-title-3 font-semibold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring'
          >
            <span className='size-8 shrink-0'>
              <SourceIcon source={calmSource(item.source)} />
            </span>
            {item.sourceName}
          </IntentLink>
        </header>

        {item.imageUrl === undefined ? null : (
          <Picture
            src={item.imageUrl}
            tint={item.tint}
            isSensitive={item.sensitive === true}
            revealLabel={notices('reveal')}
          />
        )}

        {item.caption === undefined && page === undefined ? null : (
          <div className='grid max-w-[65ch] justify-items-start gap-3'>
            {item.caption === undefined ? null : (
              <p data-slot='story-words' dir='auto' lang='' className='text-lg/relaxed break-words whitespace-pre-line'>
                {item.caption}
              </p>
            )}
            {page === undefined ? null : (
              <a
                href={page}
                // A third party's page: it is not told who sent the reader, and cannot reach back.
                rel='noopener noreferrer'
                className='inline-flex min-h-11 items-center gap-1 rounded-xs text-body font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring'
              >
                {t('storyRead', { source: item.sourceName })}
                <Icon icon={ArrowUpRight01Icon} size={18} strokeWidth={2} />
              </a>
            )}
          </div>
        )}

        {item.listing === undefined ? null : (
          <section aria-label={t('storyApp')}>
            <SectionHeader title={t('storyApp')} level={2} />
            <Lockup
              listing={item.listing}
              size={64}
              href={`/apps/${encodeURIComponent(item.listing.app.bundleId)}`}
              action={<GetButton target={appTarget(item.listing, item.getFrom)} label={source('get')} />}
              labelWords={labelWordsOf(labels)}
              revealLabel={notices('reveal')}
            />
          </section>
        )}

        {props.more.length === 0 ? null : (
          <section aria-label={t('storyMore')}>
            <SectionHeader title={t('storyMore')} href='/news' linkLabel={t('seeAll')} level={2} />
            <ul aria-label={t('storyMore')}>
              {props.more.map((other) => (
                <li key={`${other.sourceSlug}-${other.id}`} className='border-b-[0.5px] border-border'>
                  <MoreRow item={other} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </article>
  )
}
