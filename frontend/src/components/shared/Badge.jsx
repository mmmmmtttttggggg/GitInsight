export default function Badge({ children, color = 'green' }) {
  const colors = {
    green:  'bg-green-900 text-green-300',
    amber:  'bg-amber-900 text-amber-300',
    red:    'bg-red-900   text-red-300',
    gray:   'bg-gray-800  text-gray-400',
    blue:   'bg-blue-900  text-blue-300',
  }
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs
                      font-medium ${colors[color]}`}>
      {children}
    </span>
  )
}