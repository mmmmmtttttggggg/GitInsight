import { useEffect, useRef } from 'react'
import * as d3 from 'd3'

export default function D3Background() {
  const svgRef = useRef(null)  // ref = direct reference to a DOM element

  useEffect(() => {
    // This runs once when component mounts (like __init__)
    const svg = d3.select(svgRef.current)
    const width  = window.innerWidth
    const height = window.innerHeight

    // Create fake nodes (GitHub username dots)
    const nodes = Array.from({ length: 40 }, (_, i) => ({ id: i }))
    // Create fake edges between random pairs
    const links = Array.from({ length: 60 }, () => ({
      source: Math.floor(Math.random() * 40),
      target: Math.floor(Math.random() * 40)
    }))

    // D3 force simulation — nodes repel each other and
    // settle into a natural-looking layout automatically
    const simulation = d3.forceSimulation(nodes)
      .force("link",   d3.forceLink(links).distance(80))
      .force("charge", d3.forceManyBody().strength(-30))
      .force("center", d3.forceCenter(width / 2, height / 2))

    // Draw edges
    const link = svg.append("g")
      .selectAll("line")
      .data(links)
      .join("line")
      .attr("stroke", "#22553C")
      .attr("stroke-opacity", 0.3)
      .attr("stroke-width", 1)

    // Draw nodes
    const node = svg.append("g")
      .selectAll("circle")
      .data(nodes)
      .join("circle")
      .attr("r", 4)
      .attr("fill", "#38785500")
      .attr("stroke", "#387855")
      .attr("stroke-width", 1.5)

    // On each simulation tick, update positions
    simulation.on("tick", () => {
      link
        .attr("x1", d => d.source.x).attr("y1", d => d.source.y)
        .attr("x2", d => d.target.x).attr("y2", d => d.target.y)
      node
        .attr("cx", d => d.x)
        .attr("cy", d => d.y)
    })

    // Cleanup when component unmounts — stop the simulation
    return () => simulation.stop()
  }, [])

  return (
    <svg
      ref={svgRef}
      className="absolute inset-0 w-full h-full"
      style={{ opacity: 0.4 }}
    />
  )
}