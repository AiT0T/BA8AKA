'use client'

import { useSiteStore } from "@/store/site"
import Image from 'next/image'

export default function HomeHeader() {
  const { site } = useSiteStore()

  if (!site) return (
    <div className="relative w-full" aria-busy="true">
      <div className="w-full md:w-[80%] h-[25vh] rounded-xl mx-auto bg-gray-100 animate-pulse" />
      <div className="absolute left-1/2 -translate-x-1/2 -bottom-16 w-32 h-32 rounded-full bg-gray-100 border-8 border-white" />
    </div>
  )

  return (
    <div className="relative w-full">
      {/* Background Image */}
      <div className="w-full md:w-[80%] h-[25vh] rounded-xl overflow-hidden relative mx-auto">
        <Image
          src={site?.backgroundImage || '/images/background.jpg'}
          alt="Background"
          fill
          className="object-cover object-[center_12%]"
          sizes="(min-width: 1280px) calc((100vw - 288px - 64px) * 0.8), (min-width: 1024px) calc((100vw - 240px - 64px) * 0.8), (min-width: 768px) 80vw, calc(100vw - 64px)"
          priority
        />
      </div>

      {/* Avatar */}
      <div className="absolute left-1/2 -translate-x-1/2 -bottom-16">
        <div className="w-32 h-32 rounded-full bg-white p-2 shadow-lg">
          <div className="relative w-full h-full rounded-full overflow-hidden">
            <Image
              src={site?.author?.avatar || '/avatar.png'}
              alt="Avatar"
              fill
              className="object-cover"
              sizes="112px"
              priority
            />
          </div>
        </div>
      </div>
    </div>
  )
}
