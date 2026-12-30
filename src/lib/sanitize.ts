import DOMPurify from 'isomorphic-dompurify'

export const sanitizeHtml = (html: string) => DOMPurify.sanitize(html)

export const sanitizeToElement = (html: string) => {
  const element = DOMPurify.sanitize(html, { RETURN_DOM: true })
  if (!element) throw new Error('本文のHTMLを読み込めませんでした')
  return element
}
