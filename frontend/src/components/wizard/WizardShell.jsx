import GithubInput     from './GithubInput'
import GithubPreview   from './GithubPreview'
import RubricSliders   from './RubricSliders'
import JobSpecificInput from './JobSpecificInput'
import ScanDepthPicker from './ScanDepthPicker'
import ExclusionsInput from './ExclusionsInput'
import AnalyzeButton   from './AnalyzeButton'
import ModelPicker     from './ModelPicker'
import { useScanStore } from '../../store/scanStore'

export default function WizardShell() {
  const { githubUsername } = useScanStore()

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-5 pb-16">
      <h2 className="text-2xl font-bold text-white mb-2">
        Evaluate a Candidate
      </h2>

      <Section label="GitHub Profile">
        <GithubInput />
        {githubUsername && <GithubPreview />}
      </Section>

      <Section label="Evaluation Priorities (optional)">
        <RubricSliders />
      </Section>

      <Section label="Specific Requirements (optional)">
        <JobSpecificInput />
      </Section>

      <Section label="Analysis Depth">
        <ScanDepthPicker />
      </Section>

      <Section label="Exclude Profiles (optional)">
        <ExclusionsInput />
      </Section>

      <Section label="AI Model Settings">
        <ModelPicker />
      </Section>

      <AnalyzeButton />
    </div>
  )
}

function Section({ label, children }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-slate-500 uppercase tracking-widest font-medium px-1">
        {label}
      </p>
      <div className="bg-brand-card border border-brand-border/60
                      rounded-2xl p-5 shadow-sm">
        {children}
      </div>
    </div>
  )
}