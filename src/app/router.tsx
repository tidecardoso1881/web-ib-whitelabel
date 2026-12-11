import { createBrowserRouter } from 'react-router'
import { RootLayout } from '@/app/RootLayout'
import { HomePlaceholder } from '@/app/HomePlaceholder'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [{ index: true, element: <HomePlaceholder /> }],
  },
])
