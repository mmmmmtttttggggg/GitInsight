import { useScanStore } from '../../store/scanStore'
import { ROLES }        from '../../constants/roles'
import api              from '../../lib/axios'

export default function RolePicker() {
  const { setRole } = useScanStore()

  const handleSelect = async (roleKey) => {
    setRole(roleKey)
    const resp = await api.get(`/api/rubrics/template/${roleKey}`)
    useScanStore.getState().setRubricTemplate(resp.data)
  }

  // Split: 6 in grid, 1 centered
  const gridRoles   = ROLES.slice(0, 6)
  const centreRole  = ROLES[6]

  return (
    <div className="max-w-4xl mx-auto px-2">
      <h2 className="text-3xl font-bold text-white mb-2">
        Who are you hiring for?
      </h2>
      <p className="text-slate-400 mb-10 text-base">
        Select a role and we'll tailor the evaluation to what matters most.
      </p>

      {/* 3×2 grid */}
      <div className="grid grid-cols-3 gap-4 mb-4">
        {gridRoles.map(role => (
          <RoleCard key={role.key} role={role} onSelect={handleSelect} />
        ))}
      </div>

      {/* 7th card centered */}
      {centreRole && (
        <div className="flex justify-center">
          <div className="w-1/3">
            <RoleCard role={centreRole} onSelect={handleSelect} />
          </div>
        </div>
      )}
    </div>
  )
}

function RoleCard({ role, onSelect }) {
  return (
    <button
      onClick={() => onSelect(role.key)}
      className="group relative overflow-hidden rounded-2xl h-44
                 border border-brand-border/50
                 hover:border-brand-blue/50 hover:scale-[1.04]
                 hover:shadow-2xl hover:shadow-brand-violet/20
                 transition-all duration-300 text-left w-full"
    >
      {/* Faded background image */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-20
                   group-hover:opacity-30 transition-opacity duration-300"
        style={{ backgroundImage: `url(${role.image})` }}
      />

      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-brand-dark/95 via-brand-dark/60 to-transparent" />

      {/* Hover glow border */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300
                      rounded-2xl"
           style={{
             background: 'linear-gradient(135deg, rgba(59,130,246,0.15), rgba(139,92,246,0.15))',
           }} />

      {/* Content */}
      <div className="relative z-10 h-full flex flex-col justify-end p-5">
        <p className="text-white font-bold text-base group-hover:gradient-text transition-all">
          {role.label}
        </p>
        <p className="text-slate-400 text-xs mt-1 group-hover:text-slate-300 transition-colors">
          {role.sub}
        </p>
      </div>
    </button>
  )
}