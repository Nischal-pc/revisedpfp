import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { ChatWidget } from '@/components/chat-widget'
import { FxTilt } from '@/components/fx-tilt'
import { SourceCapture } from '@/components/source-capture'

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <SiteHeader />
      {/* data-fx-auto: site-wide 3D scroll layer (app/fx-3d.css). Pages can opt out with data-fx-off. */}
      <main id="main" data-fx-auto className="flex-1">{children}</main>
      <SiteFooter />
      <ChatWidget />
      <FxTilt />
      <SourceCapture />
    </div>
  )
}
