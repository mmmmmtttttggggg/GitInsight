import { Link } from 'react-router-dom'

export default function LandingCTA() {
  return (
    <section className="py-24 px-6">
      <div className="max-w-4xl mx-auto text-center relative">

        {/* Glow behind card */}
        <div className="absolute inset-0 bg-gradient-to-r from-brand-blue/10 via-brand-violet/10 to-brand-pink/10
                        rounded-3xl blur-2xl" />

        <div className="relative gradient-border rounded-3xl p-12 md:p-16 bg-brand-card">
          <h2 className="text-4xl md:text-5xl font-extrabold text-white mb-4">
            Ready to hire with{' '}
            <span className="gradient-text">confidence?</span>
          </h2>
          <p className="text-slate-400 text-lg mb-10 max-w-xl mx-auto">
            Join teams that have cut screening time by 5× and improved the quality of every hire.
          </p>

          <Link
            to="/login"
            className="inline-block px-10 py-4 rounded-full text-white font-semibold text-lg
                       bg-gradient-to-r from-brand-blue via-brand-violet to-brand-pink
                       hover:shadow-2xl hover:shadow-brand-violet/40
                       hover:scale-105 transition-all duration-300"
          >
            Get Started Free →
          </Link>

          <p className="text-slate-600 text-sm mt-6">
            No credit card required · Works on any public GitHub profile
          </p>
        </div>
      </div>
    </section>
  )
}
