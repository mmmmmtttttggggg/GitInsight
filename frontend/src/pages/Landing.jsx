import LandingNav      from '../components/landing/LandingNav'
import HeroSection     from '../components/landing/HeroSection'
import StatsBar        from '../components/landing/StatsBar'
import FeatureSection  from '../components/landing/FeatureSection'
import HowItWorks      from '../components/landing/HowItWorks'
import LandingCTA      from '../components/landing/LandingCTA'
import LandingFooter   from '../components/landing/LandingFooter'

export default function Landing() {
  return (
    <div className="min-h-screen bg-brand-dark overflow-x-hidden">
      <LandingNav />
      <HeroSection />
      <StatsBar />
      <FeatureSection />
      <HowItWorks />
      <LandingCTA />
      <LandingFooter />
    </div>
  )
}