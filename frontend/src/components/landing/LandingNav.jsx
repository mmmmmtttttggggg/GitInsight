import { Link } from 'react-router-dom'

export default function LandingNav() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50
                    backdrop-blur-md bg-brand-dark/80
                    border-b border-brand-border/40">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">

        {/* Logo */}
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-blue to-brand-pink
                          flex items-center justify-center text-white font-bold text-sm shadow-lg">
            G
          </div>
          <span className="font-semibold text-white text-lg tracking-tight">GitInsight</span>
        </div>

        {/* Nav links */}
        <div className="hidden md:flex items-center gap-8 text-sm text-brand-subtle">
          <a href="#features" className="hover:text-white transition-colors">Features</a>
          <a href="#how-it-works" className="hover:text-white transition-colors">How It Works</a>
        </div>

        {/* CTA — top right */}
        <Link
          to="/login"
          className="px-5 py-2 rounded-full text-sm font-medium text-white
                     bg-gradient-to-r from-brand-blue to-brand-violet
                     hover:shadow-lg hover:shadow-brand-blue/30
                     hover:scale-105 transition-all duration-200"
        >
          Get Started
        </Link>
      </div>
    </nav>
  )
}
