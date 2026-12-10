import type { Metadata } from 'next'
import './globals.css'
export const metadata: Metadata = {
  title: 'ViralLens — your documents, understood',
  description:
    'Ask clear questions. Get answers grounded in your own documents, with the sources to back them up.',
}
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
