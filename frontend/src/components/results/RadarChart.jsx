import { useEffect, useRef } from 'react'
import * as d3 from 'd3'

// The hero D3 visualization. Takes the dimensions object from
// the LLM result and draws a radar/spider chart.
// Now supports a secondary candidate for comparison overlays!
export default function RadarChart({ dimensions, secondaryDimensions = null }) {
  const svgRef = useRef(null)

  useEffect(() => {
    if (!dimensions) return

    const keys   = Object.keys(dimensions)
    const n      = keys.length
    const size   = 320
    const cx     = size / 2, cy = size / 2
    const maxR   = 110

    const svg = d3.select(svgRef.current)
    svg.selectAll("*").remove()

    const angleSlice = (Math.PI * 2) / n

    // Add labels wrapping logic
    const wrap = (text, width) => {
      text.each(function() {
        var text = d3.select(this),
            words = text.text().split(/\s+/).reverse(),
            word,
            line = [],
            lineNumber = 0,
            lineHeight = 1.1, // ems
            y = text.attr("y"),
            dy = parseFloat(text.attr("dy")),
            tspan = text.text(null).append("tspan").attr("x", text.attr("x")).attr("y", y).attr("dy", dy + "em")
        while (word = words.pop()) {
          line.push(word)
          tspan.text(line.join(" "))
          if (tspan.node().getComputedTextLength() > width) {
            line.pop()
            tspan.text(line.join(" "))
            line = [word]
            tspan = text.append("tspan").attr("x", text.attr("x")).attr("y", y).attr("dy", ++lineNumber * lineHeight + dy + "em").text(word)
          }
        }
      })
    }

    const axisPoints = keys.map((_, i) => ({
      x: cx + maxR * Math.cos(angleSlice * i - Math.PI / 2),
      y: cy + maxR * Math.sin(angleSlice * i - Math.PI / 2),
      label: keys[i]
    }))

    // Background Web Rings
    const levels = 5
    for(let j=0; j<levels; j++) {
      let levelFactor = maxR*((j+1)/levels);
      svg.selectAll(".levels")
         .data(keys)
         .enter()
         .append("line")
         .attr("x1", (d, i) => cx + levelFactor * Math.cos(angleSlice * i - Math.PI/2))
         .attr("y1", (d, i) => cy + levelFactor * Math.sin(angleSlice * i - Math.PI/2))
         .attr("x2", (d, i) => cx + levelFactor * Math.cos(angleSlice * (i+1) - Math.PI/2))
         .attr("y2", (d, i) => cy + levelFactor * Math.sin(angleSlice * (i+1) - Math.PI/2))
         .style("stroke", "rgba(100, 116, 139, 0.2)")
         .style("stroke-width", "1px");
    }

    // Spokes
    axisPoints.forEach(p => {
      svg.append("line")
         .attr("x1", cx).attr("y1", cy)
         .attr("x2", p.x).attr("y2", p.y)
         .attr("stroke", "rgba(100, 116, 139, 0.4)")
         .attr("stroke-width", 1)
    })

    // Labels
    axisPoints.forEach((p, i) => {
      // push label further out
      const lx = cx + (maxR + 25) * Math.cos(angleSlice * i - Math.PI / 2)
      const ly = cy + (maxR + 20) * Math.sin(angleSlice * i - Math.PI / 2)

      svg.append("text")
         .attr("x", lx).attr("y", ly)
         .attr("dy", "0.35em")
         .attr("text-anchor", "middle")
         .attr("fill", "#94a3b8")
         .attr("font-size", "10px")
         .attr("font-weight", "600")
         .style("text-transform", "uppercase")
         .style("letter-spacing", "0.05em")
         .text(p.label.replace(/_/g, ' '))
         .call(wrap, 60)
    })

    // Primary Candidate Polygon (Blue to Pink)
    const drawPolygon = (dims, stroke, fill, opacity, isSecondary) => {
      if (!dims) return
      
      const scores = keys.map(k => dims[k]?.score || 5)
      const dataPoints = scores.map((score, i) => {
        const ratio = score / 10
        return [
          cx + maxR * ratio * Math.cos(angleSlice * i - Math.PI / 2),
          cy + maxR * ratio * Math.sin(angleSlice * i - Math.PI / 2)
        ]
      })

      // Add a cool filter drop shadow for primary
      if (!isSecondary) {
        var filter = svg.append('defs').append('filter').attr('id','glow')
        filter.append('feGaussianBlur').attr('stdDeviation','2').attr('result','coloredBlur')
        var feMerge = filter.append('feMerge')
        feMerge.append('feMergeNode').attr('in','coloredBlur')
        feMerge.append('feMergeNode').attr('in','SourceGraphic')
      }

      svg.append("polygon")
         .attr("points", dataPoints.map(p => p.join(",")).join(" "))
         .attr("fill", fill)
         .attr("fill-opacity", opacity)
         .attr("stroke", stroke)
         .attr("stroke-width", isSecondary ? 1.5 : 2.5)
         .style("filter", !isSecondary ? "url(#glow)" : "none")
         
      // Draw nodes
      dataPoints.forEach((p, i) => {
         svg.append("circle")
            .attr("cx", p[0]).attr("cy", p[1])
            .attr("r", isSecondary ? 3 : 4)
            .attr("fill", stroke)
            .style("fill-opacity", 0.9)
      })
    }

    // ── Define gradients FIRST so url() references resolve ────────
    const defs = svg.append("defs")

    // Primary: Blue → Violet gradient
    const grad = defs.append("linearGradient")
                     .attr("id", "primaryGradient")
                     .attr("x1", "0%").attr("y1", "0%")
                     .attr("x2", "100%").attr("y2", "100%")
    grad.append("stop").attr("offset", "0%").attr("stop-color", "#3b82f6").attr("stop-opacity", 0.55)
    grad.append("stop").attr("offset", "100%").attr("stop-color", "#8b5cf6").attr("stop-opacity", 0.25)

    // Glow filter for primary polygon
    const filter = defs.append("filter").attr("id", "glow")
    filter.append("feGaussianBlur").attr("stdDeviation", "2.5").attr("result", "coloredBlur")
    const feMerge = filter.append("feMerge")
    feMerge.append("feMergeNode").attr("in", "coloredBlur")
    feMerge.append("feMergeNode").attr("in", "SourceGraphic")

    // ── Draw secondary (comparison) candidate FIRST (behind primary) ──
    if (secondaryDimensions) {
      // Orange overlay so it's clearly distinct from blue primary
      drawPolygon(secondaryDimensions, "#f97316", "rgba(249, 115, 22, 0.18)", 0.55, true)
    }

    // ── Draw primary candidate ON TOP ─────────────────────────────
    drawPolygon(dimensions, "#3b82f6", "url(#primaryGradient)", 0.6, false)

  }, [dimensions, secondaryDimensions])

  return (
    <div className="relative">
      <svg
        ref={svgRef}
        width={320} height={320}
        className="mx-auto"
      />
      {secondaryDimensions && (
        <div className="absolute top-0 right-0 flex flex-col gap-1 text-[10px] uppercase tracking-widest font-semibold bg-brand-dark/80 p-2 rounded-lg border border-brand-border/40 backdrop-blur-md">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-brand-blue"></div>
            <span className="text-white text-[10px]">Current</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full border border-orange-400 bg-orange-400/20"></div>
            <span className="text-slate-400 text-[10px]">Comparison</span>
          </div>
        </div>
      )}
    </div>
  )
}