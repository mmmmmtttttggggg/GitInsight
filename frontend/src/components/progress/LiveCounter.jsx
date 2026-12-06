// Thin wrapper — detail text already shown inside StepItem
// Kept as separate file for future animated counter use
export default function LiveCounter({ text }) {
  return (
    <p className="text-xs text-gray-500 font-mono">{text}</p>
  )
}