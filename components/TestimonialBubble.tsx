interface TestimonialBubbleProps {
  text: string
  author: string
  className?: string
}

export default function TestimonialBubble({ text, author, className = "" }: TestimonialBubbleProps) {
  return (
    <div className={`max-w-[280px] ${className}`}>
      <div className="bg-transparent relative">
        <div className="border border-[#2a3a66] rounded-lg p-3 text-white relative mb-2 bg-[#101d41]">
          <span className="text-sm font-medium">"{text}"</span>
          <div className="absolute w-4 h-4 bg-[#101d41] border-b border-r border-[#2a3a66] transform rotate-45 -bottom-2 left-6"></div>
        </div>
        {author && <div className="text-[#8a92af] text-sm ml-2">{author}</div>}
      </div>
    </div>
  )
}
