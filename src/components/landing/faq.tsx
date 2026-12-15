import { Plus } from '@/components/icons/plus'
import type { MessageKey } from '@/i18n/messages'
import { Text } from '@/i18n/provider'

const QUESTIONS: [question: MessageKey, answer: MessageKey][] = [
  ['faqAccountQ', 'faqAccountA'],
  ['faqExpireQ', 'faqExpireA'],
  ['faqEditQ', 'faqEditA'],
  ['faqFormatQ', 'faqFormatA'],
]

export function Faq() {
  return (
    <section id="faq" className="bg-background">
      <div className="wrap grid grid-cols-[1fr_2fr] pb-[76px] pt-[60px] max-[780px]:grid-cols-1 max-[780px]:pb-11 max-[780px]:pt-[38px]">
        {/* Anchored to the top, in line with the first question, so it stays put
            while answers open and close. */}
        <h2 className="self-start pr-6 pt-2.5 text-[clamp(37px,3.9vw,54px)] leading-none max-[780px]:mb-6 max-[780px]:pt-0 max-[780px]:text-[clamp(29px,6vw,39px)]">
          <Text id="faqTitle" />
        </h2>
        <div className="border-b-[3px] border-black">
          {QUESTIONS.map(([question, answer]) => (
            <details key={question} className="group border-t-[3px] border-black">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-[19px] text-[21px] font-extrabold leading-[1.45] tracking-[-0.03em] max-[780px]:text-lg [&::-webkit-details-marker]:hidden">
                <Text id={question} />
                <Plus className="size-[1.2em] shrink-0 transition-transform group-open:rotate-45 motion-reduce:transition-none" />
              </summary>
              <p className="pb-6 text-[17px] leading-[1.45]">
                <Text id={answer} />
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
