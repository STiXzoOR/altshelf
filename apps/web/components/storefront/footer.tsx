import { cn } from '@altshelf/ui/lib/utils'
import { IntentLink } from '@/components/storefront/intent-link'
import { LocaleLink } from '@/components/storefront/locale-link'

/**
 * `apps.apple.com`'s footer (spec §20.5), on a desktop, where the sidebar is: an iPhone and an iPad have the settings
 * sheet instead, which is where the App Store puts the same information, and a footer under a tab bar is one nobody
 * reaches.
 *
 * Three rows on the footer ground at callout size in the secondary label: the locales first, each entry parted
 * from the next by a hairline; the line of small print; the links. Every word is a prop (§18), and the rows a
 * caller does not fill are not drawn.
 */
export interface FooterLocale {
  /** The language's name in itself — "Deutsch" — which is why it is never translated. */
  label: string
  /** The same page in that language. */
  href: string
  /** The locale the link switches to; omitted where `href` already carries it. */
  locale?: string | undefined
  current?: boolean | undefined
}

export interface FooterLink {
  label: string
  href: string
  /** Off this site: opened with `rel="noopener noreferrer"`. */
  external?: boolean | undefined
}

interface FooterProps {
  /** What the stores do, in the caller's words: the App Store's copyright line. */
  note: string
  /** What the locale row is called, for a reader. Required with `locales`. */
  localesLabel?: string | undefined
  locales?: readonly FooterLocale[] | undefined
  /** What the links row is called, for a reader. Required with `links`. */
  linksLabel?: string | undefined
  links?: readonly FooterLink[] | undefined
  className?: string | undefined
}

/**
 * `.footer-contents li:after`: a 1px line in the quaternary label, 10px either side. Drawn as the next item's
 * start border so the first entry has none, which is what `:last-child:after { content: none }` does there.
 */
const ROW = 'flex flex-wrap items-center'
const ENTRY = 'inline-flex items-center border-s border-secondary px-2.5 first:border-s-0 first:ps-0'

export function Footer(props: FooterProps) {
  const hasLocales = props.locales !== undefined && props.locales.length > 0 && props.localesLabel !== undefined
  const hasLinks = props.links !== undefined && props.links.length > 0 && props.linksLabel !== undefined

  return (
    <footer
      data-slot='footer'
      className={cn(
        'hidden bg-footer px-(--gutter) py-8 text-callout text-muted-foreground desktop:block',
        props.className
      )}
    >
      {hasLocales ? (
        <ul data-slot='footer-locales' aria-label={props.localesLabel} className={cn(ROW, 'mb-4')}>
          {props.locales?.map((locale) => (
            <li key={locale.href + (locale.locale ?? '')} className={ENTRY}>
              {/* The current language is marked in data rather than `aria-current`: the page is current in one
                  language only, and a reader's "current page" is the section the sidebar already marks. */}
              <LocaleLink
                href={locale.href}
                data-current={locale.current === true ? 'true' : undefined}
                className='hover:text-foreground data-[current=true]:text-foreground'
                {...(locale.locale === undefined ? {} : { locale: locale.locale, lang: locale.locale })}
              >
                {locale.label}
              </LocaleLink>
            </li>
          ))}
        </ul>
      ) : null}
      <p data-slot='footer-note' className={hasLinks ? 'mb-2' : undefined}>
        {props.note}
      </p>
      {hasLinks ? (
        <ul data-slot='footer-links' aria-label={props.linksLabel} className={ROW}>
          {props.links?.map((link) => (
            <li key={link.href} className={ENTRY}>
              {link.external === true ? (
                <a href={link.href} rel='noopener noreferrer' className='hover:text-foreground'>
                  {link.label}
                </a>
              ) : (
                <IntentLink href={link.href} className='hover:text-foreground'>
                  {link.label}
                </IntentLink>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </footer>
  )
}
