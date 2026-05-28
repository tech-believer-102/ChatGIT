import React, { useState, useEffect, useRef, useCallback } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import { Network, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';

const NODE_COLORS = {
  focused : '#f59e0b',
  high    : '#4338ca',
  mid     : '#6366f1',
  low     : '#c7d2fe',
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

const CallGraph = () => {
  const [graphElements, setGraphElements] = useState({ nodes: [], links: [] });
  const [focusedNode, setFocusedNode]     = useState('Show All');
  const [nodeList, setNodeList]           = useState([]);
  const [hoveredNode, setHoveredNode]     = useState(null);
  const wrapperRef = useRef(null);
  const fgRef      = useRef(null);
  const [size, setSize] = useState({ width: 800, height: 500 });

  useEffect(() => {
    axios.get(`${API_BASE_URL}/api/call_graph`)
      .then(res => {
        if (res.data.functions) setNodeList(['Show All', ...res.data.functions]);
      })
      .catch(err => console.error(err));
  }, []);

  useEffect(() => {
    const loadGraph = async () => {
      try {
        const res = await axios.post(`${API_BASE_URL}/api/call_graph/visualize`, { target: focusedNode });
        if (res.data.nodes) {
          const degreeMap = {};
          res.data.edges.forEach(e => {
            degreeMap[e.source] = (degreeMap[e.source] || 0) + 1;
            degreeMap[e.target] = (degreeMap[e.target] || 0) + 1;
          });
          const nodes = res.data.nodes.map(n => ({ ...n, degree: degreeMap[n.id] || 0 }));
          const links = res.data.edges.map(e => ({ source: e.source, target: e.target }));
          setGraphElements({ nodes, links });
        }
      } catch (e) {
        console.error(e);
      }
    };
    loadGraph();
  }, [focusedNode]);

  // stronger repulsion + longer links → nodes spread out cleanly
  useEffect(() => {
    if (!fgRef.current) return;
    fgRef.current.d3Force('charge').strength(-320);
    fgRef.current.d3Force('link').distance(90);
  }, [graphElements]);

  useEffect(() => {
    const measure = () => {
      if (wrapperRef.current)
        setSize({ width: wrapperRef.current.offsetWidth, height: 500 });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const getNodeRadius = useCallback((node) =>
    Math.max(5, Math.min(13, 5 + (node.degree || 0) * 0.85))
  , []);

  const getNodeColor = useCallback((node) => {
    if (node.id === focusedNode)    return NODE_COLORS.focused;
    if ((node.degree || 0) > 8)     return NODE_COLORS.high;
    if ((node.degree || 0) > 3)     return NODE_COLORS.mid;
    return NODE_COLORS.low;
  }, [focusedNode]);

  const paintNode = useCallback((node, ctx, globalScale) => {
    const r         = getNodeRadius(node);
    const color     = getNodeColor(node);
    const isFocused = node.id === focusedNode;
    const isHovered = hoveredNode?.id === node.id;

    // glow for focused / hovered only
    if (isFocused || isHovered) {
      ctx.beginPath();
      ctx.arc(node.x, node.y, r + 6, 0, 2 * Math.PI);
      ctx.fillStyle = isFocused
        ? 'rgba(245,158,11,0.15)'
        : 'rgba(99,102,241,0.15)';
      ctx.fill();
    }

    // white border ring
    ctx.beginPath();
    ctx.arc(node.x, node.y, r + 1.5, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // main circle
    ctx.beginPath();
    ctx.arc(node.x, node.y, r, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();

    // label — ONLY on hover or focused (keeps graph clean)
    if (isHovered || isFocused) {
      const label    = node.label || node.id;
      const fontSize = Math.max(10, 12 / globalScale);
      ctx.font       = `600 ${fontSize}px Inter, system-ui, sans-serif`;
      const tw  = ctx.measureText(label).width;
      const pad = fontSize * 0.45;
      const pw  = tw + pad * 2;
      const ph  = fontSize + pad * 2;
      const px  = node.x - pw / 2;
      const py  = node.y + r + 4;

      // shadow for readability
      ctx.shadowColor   = 'rgba(0,0,0,0.18)';
      ctx.shadowBlur    = 6;
      ctx.fillStyle     = isFocused ? 'rgba(120,53,15,0.92)' : 'rgba(30,27,75,0.88)';
      roundRect(ctx, px, py, pw, ph, ph / 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle    = '#ffffff';
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(label, node.x, py + pad);
    }

    node.__r = r;
  }, [focusedNode, hoveredNode, getNodeColor, getNodeRadius]);

  const handleNodeHover = useCallback((node) => {
    setHoveredNode(node || null);
    document.body.style.cursor = node ? 'pointer' : 'default';
  }, []);

  // zoom to fit after simulation settles
  const handleEngineStop = useCallback(() => {
    fgRef.current?.zoomToFit(400, 48);
  }, []);

  const handleZoomIn  = () => fgRef.current?.zoom(1.4, 300);
  const handleZoomOut = () => fgRef.current?.zoom(0.7, 300);
  const handleFit     = () => fgRef.current?.zoomToFit(400, 48);

  return (
    <div className="call-graph-container" ref={wrapperRef}>

      {/* header */}
      <div className="call-graph-header">
        <div className="call-graph-title">
          <Network size={15} style={{ color: 'var(--accent)' }} />
          <span>Call Graph Visualization</span>
        </div>
        <div className="call-graph-controls">
          <select
            className="call-graph-select"
            value={focusedNode}
            onChange={e => setFocusedNode(e.target.value)}
          >
            {nodeList.map(f => <option key={f} value={f}>{f}</option>)}
          </select>
          <div className="cg-zoom-btns">
            <button className="cg-icon-btn" onClick={handleZoomIn}  title="Zoom in" ><ZoomIn    size={13}/></button>
            <button className="cg-icon-btn" onClick={handleZoomOut} title="Zoom out"><ZoomOut   size={13}/></button>
            <button className="cg-icon-btn" onClick={handleFit}     title="Fit view"><Maximize2 size={13}/></button>
          </div>
          <div className="call-graph-stats">
            {graphElements.nodes.length} nodes · {graphElements.links.length} edges
          </div>
        </div>
      </div>

      {/* legend */}
      <div className="cg-legend">
        <span className="cg-legend-item"><span className="cg-dot" style={{ background: NODE_COLORS.focused }}/> Focused</span>
        <span className="cg-legend-item"><span className="cg-dot" style={{ background: NODE_COLORS.high    }}/> Hub (degree &gt; 8)</span>
        <span className="cg-legend-item"><span className="cg-dot" style={{ background: NODE_COLORS.mid     }}/> Connector</span>
        <span className="cg-legend-item"><span className="cg-dot" style={{ background: NODE_COLORS.low     }}/> Leaf</span>
        <span className="cg-legend-sep"/>
        <span className="cg-legend-item"><span className="cg-edge-line"/> Caller → Callee</span>
        <span className="cg-legend-sep"/>
        <span className="cg-legend-hint">Hover a node to see its label</span>
      </div>

      {/* canvas */}
      <div className="call-graph-canvas">
        <ForceGraph2D
          ref={fgRef}
          graphData={graphElements}
          nodeLabel=""
          backgroundColor="#f8f9ff"
          width={size.width}
          height={size.height}
          linkDirectionalArrowLength={5}
          linkDirectionalArrowRelPos={1}
          linkColor={() => 'rgba(99, 102, 241, 0.18)'}
          linkWidth={1}
          nodeCanvasObject={paintNode}
          nodePointerAreaPaint={(node, color, ctx) => {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(node.x, node.y, (node.__r || 6) + 6, 0, 2 * Math.PI);
            ctx.fill();
          }}
          onNodeHover={handleNodeHover}
          onEngineStop={handleEngineStop}
          warmupTicks={80}
          cooldownTicks={60}
          d3AlphaDecay={0.025}
          d3VelocityDecay={0.35}
        />
      </div>
    </div>
  );
};

export default CallGraph;
