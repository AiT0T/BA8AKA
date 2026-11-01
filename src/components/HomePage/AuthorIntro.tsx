'use client'

import { useSiteStore } from "@/store/site"

export default function AuthorIntro() {
  const { site } = useSiteStore()

  if (!site) return (
    <div className="mt-4 space-y-2 animate-pulse" aria-busy="true">
      <div className="h-4 w-full bg-gray-100 rounded" />
      <div className="h-4 w-4/5 bg-gray-100 rounded" />
    </div>
  )

  return (
    <p className="text-gray-600 mt-4">
      你好 👋，我是{" "}
      <span className="bg-[#e8f5e9] px-2 py-0.5 rounded">
        {site?.author?.name || 'ObjectX'}
      </span>
      ，
      {site?.author?.description || '一个热爱生活和分享技术的前端工程师'}
    </p>
  )
}
