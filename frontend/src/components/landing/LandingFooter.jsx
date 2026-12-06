export default function LandingFooter() {
  return (
    <footer className="py-10 px-6 border-t border-brand-border/30">
      <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-gradient-to-br from-brand-blue to-brand-pink
                          flex items-center justify-center text-white font-bold text-xs">
            G
          </div>
          <span className="text-slate-500 text-sm">GitInsight · Smarter hiring, faster.</span>
        </div>
        <p className="text-slate-600 text-xs">
          © {new Date().getFullYear()} GitInsight. Built for teams who care about engineering quality.
        </p>
      </div>
    </footer>
  )
}
