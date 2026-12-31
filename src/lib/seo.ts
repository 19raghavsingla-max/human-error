import { getVerifiedAuthorSameAs, getVerifiedBookSameAs } from './config';
import type { BookCatalog, ChapterMeta, PartMeta } from '../types/book';

export type SeoPageType = 'WebPage' | 'AboutPage' | 'ProfilePage' | 'CollectionPage';
export type OgType = 'website' | 'book' | 'article' | 'profile';

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export interface PageSeoOptions {
  robotsIndexable?: boolean;
  ogType?: OgType;
  pageType?: SeoPageType;
  breadcrumbs?: readonly BreadcrumbItem[];
  chapter?: ChapterMeta | null;
  part?: PartMeta | null;
  canonicalPath?: string;
}

const LD_JSON_ID = 'human-error-ldjson';
const OG_IMAGE_WIDTH = '1200';
const OG_IMAGE_HEIGHT = '630';
const OG_IMAGE_ALT = 'Front cover artwork for HUMAN ERROR by Raghav Singla';

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  const selector = `meta[${attr}="${key}"]`;
  let el = document.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string, hreflang?: string): void {
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]:not([hreflang])`;
  let link = document.querySelector(selector);
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', rel);
    if (hreflang) link.setAttribute('hreflang', hreflang);
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function removeLink(rel: string, hreflang?: string): void {
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]:not([hreflang])`;
  document.querySelector(selector)?.remove();
}

export function applySeoMetadata(params: {
  title: string;
  description?: string;
  catalog: BookCatalog;
  siteUrl: string;
  isGlobalIndexable: boolean;
  options?: PageSeoOptions;
}): void {
  if (typeof document === 'undefined') return;
  const { title, description, catalog, siteUrl, isGlobalIndexable, options } = params;
  const indexable =
    typeof options?.robotsIndexable === 'boolean'
      ? options.robotsIndexable && isGlobalIndexable
      : isGlobalIndexable;

  document.title = title;
  upsertMeta('property', 'og:title', title);
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('property', 'og:type', options?.ogType ?? 'website');
  upsertMeta('property', 'og:locale', 'en_US');
  upsertMeta('property', 'og:site_name', catalog.title);
  upsertMeta('name', 'twitter:card', 'summary_large_image');

  if (description) {
    upsertMeta('name', 'description', description);
    upsertMeta('property', 'og:description', description);
    upsertMeta('name', 'twitter:description', description);
  }

  upsertMeta(
    'name',
    'robots',
    indexable
      ? 'index, follow, max-image-preview:large, max-snippet:-1'
      : 'noindex, nofollow, noarchive, nosnippet',
  );

  const normalizedBase = siteUrl.replace(/\/+$/, '');
  const currentPath =
    options?.canonicalPath ?? (typeof window !== 'undefined' ? window.location.pathname : '/');
  const cleanPath = currentPath === '/' ? '/' : currentPath.replace(/\/+$/, '');

  if (normalizedBase && indexable) {
    const canonicalUrl = `${normalizedBase}${cleanPath}`;
    const ogImageUrl = `${normalizedBase}/og-cover.jpg`;
    upsertLink('canonical', canonicalUrl);
    upsertLink('alternate', canonicalUrl, 'en');
    upsertLink('alternate', canonicalUrl, 'x-default');
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', ogImageUrl);
    upsertMeta('property', 'og:image:type', 'image/jpeg');
    upsertMeta('property', 'og:image:width', OG_IMAGE_WIDTH);
    upsertMeta('property', 'og:image:height', OG_IMAGE_HEIGHT);
    upsertMeta('property', 'og:image:alt', OG_IMAGE_ALT);
    upsertMeta('name', 'twitter:image', ogImageUrl);
    upsertMeta('name', 'twitter:image:alt', OG_IMAGE_ALT);
    upsertMeta('property', 'book:author', catalog.author);

    updateJsonLdGraph({
      siteUrl: normalizedBase,
      canonicalUrl,
      title,
      description: description ?? catalog.backCoverDescription[0],
      catalog,
      options,
    });
  } else if (!indexable) {
    removeLink('canonical');
    removeLink('alternate', 'en');
    removeLink('alternate', 'x-default');
    document.getElementById(LD_JSON_ID)?.remove();
  }
}

function updateJsonLdGraph(args: {
  siteUrl: string;
  canonicalUrl: string;
  title: string;
  description: string;
  catalog: BookCatalog;
  options?: PageSeoOptions;
}): void {
  const { siteUrl, canonicalUrl, title, description, catalog, options } = args;
  const authorId = `${siteUrl}/author#author`;
  const websiteId = `${siteUrl}/#website`;
  const bookId = `${siteUrl}/#book`;
  const webpageId = `${canonicalUrl}#webpage`;

  const authorSameAs = getVerifiedAuthorSameAs();
  const bookSameAs = getVerifiedBookSameAs();

  const personNode: Record<string, unknown> = {
    '@type': 'Person',
    '@id': authorId,
    name: catalog.author,
    description: catalog.aboutAuthor,
    url: `${siteUrl}/author`,
  };
  if (authorSameAs.length > 0) {
    personNode.sameAs = authorSameAs;
  }

  const websiteNode: Record<string, unknown> = {
    '@type': 'WebSite',
    '@id': websiteId,
    name: catalog.title,
    alternateName: `${catalog.title} — ${catalog.author}`,
    url: `${siteUrl}/`,
    inLanguage: 'en',
    description: catalog.backCoverDescription[0],
    creator: { '@id': authorId },
  };

  // Genuine book metadata only — never invent ISBN, publisher, datePublished, or ratings.
  const bookNode: Record<string, unknown> = {
    '@type': 'Book',
    '@id': bookId,
    name: catalog.title,
    alternateName: 'Human Error',
    author: { '@id': authorId },
    bookEdition: catalog.edition,
    numberOfPages: catalog.totalPages,
    inLanguage: 'en',
    genre: catalog.subtitle,
    abstract: catalog.epigraph,
    description: catalog.backCoverDescription[0],
    isAccessibleForFree: true,
    copyrightNotice: catalog.copyright,
    copyrightHolder: { '@id': authorId },
    image: `${siteUrl}/og-cover.jpg`,
    url: `${siteUrl}/`,
    hasPart: catalog.parts.map((part) => ({
      '@type': 'CreativeWork',
      position: part.number,
      name: part.title,
      description: part.intro,
      url: `${siteUrl}/part/${part.number}`,
      inLanguage: 'en',
    })),
  };
  if (bookSameAs.length > 0) {
    bookNode.sameAs = bookSameAs;
  }

  const webpageNode: Record<string, unknown> = {
    '@type': options?.pageType ?? 'WebPage',
    '@id': webpageId,
    name: title,
    description,
    url: canonicalUrl,
    inLanguage: 'en',
    isPartOf: { '@id': websiteId },
    about: { '@id': bookId },
  };

  const graph: Record<string, unknown>[] = [websiteNode, personNode, bookNode, webpageNode];

  if (options?.chapter) {
    const ch = options.chapter;
    const chapterNode: Record<string, unknown> = {
      '@type': 'Chapter',
      '@id': `${canonicalUrl}#chapter`,
      name: ch.title,
      position: ch.number,
      pageStart: ch.pageStart,
      wordCount: ch.wordCount,
      inLanguage: 'en',
      isAccessibleForFree: true,
      url: canonicalUrl,
      author: { '@id': authorId },
      isPartOf: options.part
        ? {
            '@type': 'CreativeWork',
            name: `Part ${options.part.number}: ${options.part.title}`,
            url: `${siteUrl}/part/${options.part.number}`,
            isPartOf: { '@id': bookId },
          }
        : { '@id': bookId },
    };
    graph.push(chapterNode);
    webpageNode.mainEntity = { '@id': `${canonicalUrl}#chapter` };
  }

  if (options?.breadcrumbs && options.breadcrumbs.length > 0) {
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${canonicalUrl}#breadcrumb`,
      itemListElement: options.breadcrumbs.map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: item.name,
        item: `${siteUrl}${item.path === '/' ? '/' : item.path}`,
      })),
    });
    webpageNode.breadcrumb = { '@id': `${canonicalUrl}#breadcrumb` };
  }

  const existing = document.getElementById(LD_JSON_ID);
  const script = existing instanceof HTMLScriptElement ? existing : document.createElement('script');
  script.id = LD_JSON_ID;
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': graph,
  });
  if (!existing) {
    document.head.appendChild(script);
  }
}
