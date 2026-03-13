import Link from 'next/link'
import Image from 'next/image'

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
      <Link href="/" className="mb-8 flex items-center gap-2">
        <Image
          src="/logo.png"
          alt="Project X Logo"
          width={48}
          height={48}
          className="h-12 w-12"
        />
        <span className="text-2xl font-heading font-bold">Project X</span>
      </Link>
      <div className="w-full max-w-md">{children}</div>
    </div>
  )
}

