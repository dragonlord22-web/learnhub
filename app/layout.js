import './globals.css'

export const metadata = {
  title: 'Learn Hub',
  description: 'Lecture materials, AI practice questions and progress tracking in one place.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
