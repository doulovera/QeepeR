import type { SVGProps } from 'react'

import { Edit } from '@/components/icons/edit'
import { Pause } from '@/components/icons/pause'
import { Plug } from '@/components/icons/plug'
import { Search } from '@/components/icons/search'
import type { MessageKey } from '@/i18n/messages'
import { Text } from '@/i18n/provider'
import { cn } from '@/lib'

const FEATURES: {
  icon: (props: SVGProps<SVGSVGElement>) => React.ReactNode
  title: MessageKey
  body: MessageKey
  color: string
}[] = [
  {
    icon: Edit,
    title: 'featureEditTitle',
    body: 'featureEditBody',
    color: 'bg-[#ffdf57]',
  },
  {
    icon: Plug,
    title: 'featureAiTitle',
    body: 'featureAiBody',
    color: 'bg-blush',
  },
  {
    icon: Pause,
    title: 'featurePauseTitle',
    body: 'featurePauseBody',
    color: 'bg-[#bca6ff]',
  },
  {
    icon: Search,
    title: 'featureFindTitle',
    body: 'featureFindBody',
    color: 'bg-mint',
  },
]

export function Features() {
  return (
    <section id="features" className="border-b-[3px] border-black bg-white">
      <div className="wrap pb-[76px] pt-[60px] max-[780px]:pb-11 max-[780px]:pt-[38px]">
        <h2 className="flex items-center gap-[15px] text-[clamp(37px,3.9vw,54px)] leading-none max-[780px]:items-start max-[780px]:gap-2.5 max-[780px]:text-[clamp(29px,6vw,39px)]">
          <svg
            viewBox="0 0 100 100"
            aria-hidden="true"
            className="w-[0.9em] shrink-0 text-accent"
          >
            <path
              stroke="currentColor"
              strokeWidth="15"
              d="M50 0V100M0 50H100M15 15L85 85M15 85L85 15"
            />
          </svg>
          <Text id="featuresTitle" />
        </h2>
        <div className="mt-9 grid grid-cols-2 gap-6 max-[1020px]:gap-4 max-[780px]:mt-[26px] max-[780px]:gap-[19px] max-[600px]:grid-cols-1">
          {FEATURES.map(({ icon: Icon, title, body, color }) => (
            <article
              key={title}
              className={cn(
                'rounded-[14px] border-[3px] border-black p-6 shadow-[5px_5px_0_#000] max-[1020px]:p-[18px] max-[600px]:flex max-[600px]:gap-4',
                color,
              )}
            >
              <div className="mb-[22px] grid size-[50px] shrink-0 -rotate-6 place-items-center rounded-[10px] border-[2.5px] border-black bg-white shadow-[3px_3px_0_#000] max-[780px]:mb-4 max-[780px]:size-[38px] max-[600px]:mb-0">
                <Icon className="size-[30px] max-[780px]:size-[23px]" />
              </div>
              <div>
                <h3 className="text-[29px] leading-none max-[780px]:text-[25px]">
                  <Text id={title} />
                </h3>
                <p className="mt-2.5 text-[17px] leading-[1.45] max-[780px]:mt-1.5 max-[780px]:text-base">
                  <Text id={body} />
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
