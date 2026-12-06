import { useNavigate } from 'react-router-dom'

export default function NotFound() {
  const navigate = useNavigate()
  return (
    <div className="min-h-screen bg-brand-dark flex flex-col
                    items-center justify-center text-white">
      <p className="text-7xl font-bold text-brand-green mb-4">404</p>
      <p className="text-xl text-gray-400 mb-8">Page not found</p>
      <button
        onClick={() => navigate('/')}
        className="px-6 py-3 bg-brand-green rounded-lg
                   hover:bg-brand-mid transition-colors"
      >
        Go Home
      </button>
    </div>
  )
}