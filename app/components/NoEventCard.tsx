'use client'

export default function NoEventCard() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-[#f9f7f4] px-4">
      <div className="w-full max-w-sm">
        {/* Logo Mark */}
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 bg-[#1a5c2e] rounded-full flex items-center justify-center">
            <span className="text-3xl font-bold italic text-[#c9a84c]">VG</span>
          </div>
        </div>

        {/* Brand Name */}
        <div className="text-center mb-2">
          <div className="text-2xl font-bold flex items-center justify-center gap-1">
            <span className="text-[#c9a84c] italic">Vibe</span>
            <span className="text-gray-400">to</span>
            <span className="text-[#1a4f8a]">Guide</span>
          </div>
        </div>

        {/* Tagline */}
        <p className="text-center text-sm text-gray-500 mb-6">Good Vibes. Good Guide.</p>

        {/* Divider */}
        <div className="h-1 bg-[#1a5c2e] rounded-full mb-8"></div>

        {/* Content */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-[#111111] mb-3">
            No upcoming events right now
          </h1>
          <p className="text-sm text-gray-600">
            Follow us to stay updated on the next experience.
          </p>
        </div>

        {/* Social Buttons */}
        <div className="flex gap-3 mb-8 justify-center">
          <a
            href="https://instagram.com/vibetoguide"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-full border-2 border-[#1a5c2e] text-[#1a5c2e] text-sm font-semibold hover:bg-[#1a5c2e] hover:text-[#c9a84c] transition-colors"
          >
            Instagram
          </a>
          <a
            href="https://tiktok.com/@vibetoguide"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-full border-2 border-[#1a5c2e] text-[#1a5c2e] text-sm font-semibold hover:bg-[#1a5c2e] hover:text-[#c9a84c] transition-colors"
          >
            TikTok
          </a>
          <a
            href="https://wa.me/254717156825"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-full border-2 border-[#1a5c2e] text-[#1a5c2e] text-sm font-semibold hover:bg-[#1a5c2e] hover:text-[#c9a84c] transition-colors"
          >
            WhatsApp
          </a>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-gray-400">© Vibe to Guide</p>
      </div>
    </div>
  )
}
