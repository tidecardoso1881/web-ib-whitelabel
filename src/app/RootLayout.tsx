import { Outlet } from 'react-router'
import { ScreenSizeGuard } from './ScreenSizeGuard'

export function RootLayout() {
  return (
    <div className="min-h-dvh">
      <ScreenSizeGuard>
        <Outlet />
      </ScreenSizeGuard>
    </div>
  )
}
