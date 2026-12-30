import { loadDefaultJapaneseParser } from 'budoux'
import { getServerSession } from 'next-auth'
import { draftMode } from 'next/headers'
import { notFound } from 'next/navigation'
import { getInterviewById } from '@/lib/api/microcms'
import { authOptions } from '@/lib/auth'
import { formatJaDate } from '@/lib/date'
import { canViewInterview, getVisibilityLabel, MASK_PLACEHOLDER } from '@/lib/permission'
import { sanitizeHtml, sanitizeToElement } from '@/lib/sanitize'
import wordStyles from '@/components/WordUnit/WordUnit.module.scss'
import { InterviewTitle } from '@/components/InterviewTitle'
import { LoginPrompt } from './_parts/components/LoginPrompt'
import { InterviewDetailView } from './_parts/view'
import type { IndexNavigationItem } from './_parts/components/IndexNavigation/IndexNavigation'

const parser = loadDefaultJapaneseParser()

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const segmentToHtml = (text: string) =>
  parser
    .parse(text)
    .map(s => `<span class="${wordStyles.word}">${escapeHtml(s)}</span>`)
    .join('')

type InterviewDetailPageProps = {
  params: Promise<{
    slug: string
  }>
  searchParams: Promise<{
    draftKey?: string
  }>
}

export default async function InterviewDetailPage({
  params,
  searchParams,
}: InterviewDetailPageProps) {
  const session = await getServerSession(authOptions)
  const { slug } = await params
  const { draftKey } = await searchParams

  const { isEnabled: isDraft } = await draftMode()
  const previewDraftKey = isDraft && draftKey ? draftKey : undefined

  try {
    const interview = await getInterviewById(
      slug,
      previewDraftKey ? { draftKey: previewDraftKey } : undefined
    )
    if (!previewDraftKey && !canViewInterview(interview, session)) {
      const callbackUrl = `/interview/${slug}`
      const isSecret = interview.visibility.includes('secret')
      return (
        <LoginPrompt
          callbackUrl={callbackUrl}
          heading={
            isSecret ? (
              MASK_PLACEHOLDER
            ) : (
              <InterviewTitle>{interview.title ?? interview.guest}</InterviewTitle>
            )
          }
          guest={MASK_PLACEHOLDER}
          dateTime={isSecret ? undefined : interview.date}
          formattedDate={
            isSecret ? MASK_PLACEHOLDER : interview.date ? formatJaDate(interview.date) : null
          }
          visibility={getVisibilityLabel(interview.visibility)}
        />
      )
    }
    const namePattern = /^([^\p{ASCII}]+?)[:：](.*)$/su
    const colonPattern = /^[:：]\s*/
    const processInterviewHtml = (html: string) => {
      const body = sanitizeToElement(html)
      const { ownerDocument } = body

      const replaceWithNameList = (p: Element, name: string) => {
        const dl = ownerDocument.createElement('dl')
        const dt = ownerDocument.createElement('dt')
        const dd = ownerDocument.createElement('dd')
        dt.textContent = name
        dd.append(...p.childNodes)
        dl.append(dt, dd)
        p.replaceWith(dl)
      }

      body.querySelectorAll('p').forEach(p => {
        const [first, second] = p.childNodes
        if (!first) return

        // ケース1: 先頭が text node で「名前 + コロン」を含む
        if (first.nodeType === first.TEXT_NODE) {
          const match = (first.textContent ?? '').match(namePattern)
          if (!match) return
          const [, name, rest] = match
          first.textContent = rest.replace(/^\s+/, '')
          replaceWithNameList(p, name)
          return
        }

        // ケース2: 先頭 element の text がマルチバイト文字のみ + 直後 text がコロンで始まる
        if (first.nodeType === first.ELEMENT_NODE) {
          const elText = first.textContent ?? ''

          // ケース3: 先頭 element 内に「名前 + コロン」がすべて入っている
          const elInnerMatch = elText.match(/^([^\p{ASCII}]+?)[:：]\s*$/u)
          if (elInnerMatch) {
            const [, name] = elInnerMatch
            first.remove()
            if (second && second.nodeType === second.TEXT_NODE)
              second.textContent = (second.textContent ?? '').replace(/^\s+/, '')
            replaceWithNameList(p, name)
            return
          }

          if (!/^[^\p{ASCII}]+$/u.test(elText)) return
          if (!second || second.nodeType !== second.TEXT_NODE) return
          const secondText = second.textContent ?? ''
          if (!colonPattern.test(secondText)) return
          second.textContent = secondText.replace(colonPattern, '')
          first.remove()
          replaceWithNameList(p, elText)
        }
      })

      body.querySelectorAll('h2').forEach(h2 => {
        const text = h2.textContent ?? ''
        const i = text.indexOf('——')
        h2.innerHTML =
          i < 0
            ? segmentToHtml(text)
            : `${segmentToHtml(text.slice(0, i))}<small>${segmentToHtml(text.slice(i))}</small>`
      })

      body.querySelectorAll('h3').forEach(h3 => {
        h3.innerHTML = segmentToHtml(h3.textContent ?? '')
      })

      return body
    }

    const introductionBody = interview.introduction
      ? processInterviewHtml(interview.introduction)
      : null
    const contentBody = processInterviewHtml(interview.content ?? '')

    const indexNavigationList: IndexNavigationItem[] = [...contentBody.querySelectorAll('h2')].map(
      h2 => ({
        id: h2.id,
        text: <InterviewTitle>{h2.textContent ?? ''}</InterviewTitle>,
      })
    )

    const memberList = (interview.member ?? []).map(m => ({
      name: m.name,
      roll: m.roll,
      tagList: [...(m.isGuest ? ['ゲスト'] : []), ...(m.isFacilitator ? ['ファシリテーター'] : [])],
    }))

    const heading = <InterviewTitle>{interview.title ?? interview.guest}</InterviewTitle>

    return (
      <InterviewDetailView
        heading={heading}
        guest={interview.guest}
        dateTime={interview.date}
        formattedDate={interview.date ? formatJaDate(interview.date) : null}
        sanitizedIntroduction={
          introductionBody ? sanitizeHtml(introductionBody.innerHTML) : undefined
        }
        sanitizedContent={sanitizeHtml(contentBody.innerHTML)}
        indexNavigationList={indexNavigationList}
        memberList={memberList}
        visibility={getVisibilityLabel(interview.visibility)}
      />
    )
  } catch (error) {
    console.error(error)
    notFound()
  }
}
