import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ReactFlow,
  ViewportPortal,
  useViewportStore,
  type Node,
  type NodeProps,
  type ReactFlowInstance,
  type ViewportStore,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  canopyNodeWidth,
  lifeDates,
  type Person,
  type Site,
} from "../src/model.ts";

type PersonNode = Node<
  { person: Person; index: number; active: boolean },
  "person"
>;
const zoomLevel = (state: ViewportStore) =>
  state.transform[2] < 0.6
    ? "overview"
    : state.transform[2] < 1.3
      ? "family"
      : "detail";

function PersonCard({ data }: NodeProps<PersonNode>) {
  const level = useViewportStore(zoomLevel);
  const { person, index, active } = data;
  const dates = level === "detail" ? lifeDates(person) : "";
  return (
    <div className="person" title={person.name}>
      <span
        className={"node-avatar" + (active ? " active" : "")}
        style={{ background: index % 2 ? "#c7e0eb" : "#cde6d8" }}
      >
        {person.photo ? <img src={person.photo} alt="" /> : person.initials}
      </span>
      {(level !== "overview" || active || index < 2) && (
        <span className="node-caption">
          {level === "detail" ? person.name : person.given.split(" ")[0]}
          {dates && <small>{dates}</small>}
        </span>
      )}
    </div>
  );
}
const nodeTypes = { person: PersonCard };

export function Tree({
  data,
  selected,
  focus,
  onSelect,
}: {
  data: Site;
  selected: string;
  focus: number;
  onSelect: (id: string) => void;
}) {
  const host = useRef<HTMLElement>(null);
  const [flow, setFlow] = useState<ReactFlowInstance<PersonNode> | null>(null);
  const { diagram } = data;
  const nodes = useMemo<PersonNode[]>(
    () =>
      data.people.map((person, index) => {
        const center = diagram.positions[person.id],
          width = canopyNodeWidth(person);
        return {
          id: person.id,
          type: "person",
          position: { x: center.x - width / 2, y: center.y - 50 },
          width,
          height: 100,
          ariaLabel: person.name,
          ariaRole: "button",
          data: { person, index, active: person.id === selected },
        };
      }),
    [data.people, diagram, selected],
  );
  const fit = useCallback(() => {
    if (!flow || !host.current) return;
    const { clientWidth: w, clientHeight: h } = host.current;
    const zoom = Math.max(
      0.003,
      Math.min((w - 30) / diagram.width, (h - 52) / diagram.height, 1.55),
    );
    void flow.setViewport({
      x: (w - diagram.width * zoom) / 2,
      y: (h - diagram.height * zoom) / 2,
      zoom,
    });
  }, [flow, diagram]);
  useEffect(() => {
    fit();
    const el = host.current!;
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (width !== el.clientWidth) {
        width = el.clientWidth;
        fit();
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [fit]);
  useEffect(() => {
    if (flow && focus && diagram.positions[selected]) {
      const { x, y } = diagram.positions[selected];
      void flow.setCenter(x, y, { zoom: 1.8 });
    }
  }, [flow, selected, focus, diagram]);
  return (
    <section
      className="canvas"
      ref={host}
      tabIndex={0}
      aria-label="Family canopy"
      onKeyDown={(e) => {
        if (!flow) return;
        const id = (e.target as HTMLElement)
          .closest(".react-flow__node")
          ?.getAttribute("data-id");
        const { x, y, zoom } = flow.getViewport();
        if (id && (e.key === "Enter" || e.key === " ")) onSelect(id);
        else if (e.key === "+" || e.key === "=") void flow.zoomIn();
        else if (e.key === "-") void flow.zoomOut();
        else if (e.key === "0") fit();
        else if (
          e.key === "ArrowLeft" ||
          e.key === "ArrowRight" ||
          e.key === "ArrowUp" ||
          e.key === "ArrowDown"
        ) {
          void flow.setViewport({
            x:
              x +
              (e.key === "ArrowLeft" ? 50 : e.key === "ArrowRight" ? -50 : 0),
            y: y + (e.key === "ArrowUp" ? 50 : e.key === "ArrowDown" ? -50 : 0),
            zoom,
          });
        } else return;
        e.preventDefault();
      }}
    >
      <ReactFlow<PersonNode>
        nodes={nodes}
        nodeTypes={nodeTypes}
        onInit={setFlow}
        onNodeClick={(_, node) => onSelect(node.id)}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        nodesFocusable
        disableKeyboardA11y
        deleteKeyCode={null}
        minZoom={0.003}
        maxZoom={5}
      >
        <ViewportPortal>
          <svg
            className="canopy-connectors"
            aria-hidden="true"
            width={diagram.width}
            height={diagram.height}
          >
            {diagram.paths.map((d, i) => (
              <path
                key={i}
                d={d}
                fill="none"
                stroke="#529079"
                strokeWidth={2}
              />
            ))}
          </svg>
        </ViewportPortal>
      </ReactFlow>
      <div className="tools">
        <button onClick={fit}>Fit tree</button>
        <button aria-label="Zoom out" onClick={() => void flow?.zoomOut()}>
          −
        </button>
        <button aria-label="Zoom in" onClick={() => void flow?.zoomIn()}>
          +
        </button>
      </div>
    </section>
  );
}
