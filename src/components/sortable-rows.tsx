"use client";

import { useState, useTransition, type ReactNode } from "react";
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";

export type SortableItem = { id: string; node: ReactNode };

/**
 * Server-rendered rows made draggable. Each row is passed in as JSX; the handle on the left
 * reorders them (mouse, touch, keyboard). Saves the new order on drop; the number column updates live.
 */
export function SortableRows({
  items,
  onReorder,
  enabled = true,
  className,
}: {
  items: SortableItem[];
  onReorder: (orderedIds: string[]) => Promise<void>;
  enabled?: boolean;
  className?: string;
}) {
  const [, start] = useTransition();
  // Local order, reset whenever the server list changes (add/remove) — "state from props" pattern.
  const serverKey = items.map((i) => i.id).join("|");
  const [state, setState] = useState({
    key: serverKey,
    order: items.map((i) => i.id),
  });
  const order = state.key === serverKey ? state.order : items.map((i) => i.id);
  const setOrder = (next: string[]) =>
    setState({ key: serverKey, order: next });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const byId = new Map(items.map((i) => [i.id, i.node]));

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = order.indexOf(String(active.id));
    const to = order.indexOf(String(over.id));
    const next = arrayMove(order, from, to);
    setOrder(next);
    start(() => onReorder(next));
  }

  if (!enabled) {
    return (
      <ol className={className}>
        {order.map((id, i) => (
          <li key={id} className="flex items-center gap-2 px-2 py-1.5">
            <span className="w-6 shrink-0 text-right text-muted-foreground/60 tabular-nums">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">{byId.get(id)}</div>
          </li>
        ))}
      </ol>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
    >
      <SortableContext items={order} strategy={verticalListSortingStrategy}>
        <ol className={className}>
          {order.map((id, i) => (
            <Row key={id} id={id} index={i}>
              {byId.get(id)}
            </Row>
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
}

function Row({
  id,
  index,
  children,
}: {
  id: string;
  index: number;
  children: ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "flex items-center gap-1 bg-background px-1 py-1.5",
        isDragging && "relative z-10 rounded-md shadow-lg ring-1 ring-border",
      )}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        className="shrink-0 cursor-grab touch-none rounded p-1 text-muted-foreground/60 hover:text-foreground active:cursor-grabbing"
        aria-label="Reorder"
      >
        <GripVertical className="size-4" />
      </button>
      <span className="w-5 shrink-0 text-right text-muted-foreground/60 tabular-nums">
        {index + 1}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </li>
  );
}
