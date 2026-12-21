"use client";

import { useState, type ReactNode } from "react";
import { Reorder, useDragControls } from "framer-motion";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Task } from "@/types";

interface SortableTaskListProps {
  tasks: Task[];
  /** Persists the new order. Rejecting puts the list back as it was. */
  onReorder: (orderedIds: string[]) => Promise<void>;
  renderTask: (task: Task) => ReactNode;
}

export function SortableTaskList({ tasks, onReorder, renderTask }: SortableTaskListProps) {
  // The order being dragged or saved. null means "whatever Firestore says".
  const [pendingIds, setPendingIds] = useState<string[] | null>(null);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  // Tasks added or removed elsewhere mid-drag still show up (or drop out).
  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  const ordered = pendingIds
    ? [
        ...pendingIds.flatMap((id) => taskMap.get(id) ?? []),
        ...tasks.filter((t) => !pendingIds.includes(t.id)),
      ]
    : tasks;
  const ids = ordered.map((t) => t.id);

  async function save(next: string[]) {
    setFailed(false);
    setPendingIds(next);
    try {
      await onReorder(next);
    } catch (error) {
      console.error("Failed to reorder tasks", error);
      setFailed(true);
    }
    // Leave it alone if another move started while this one was saving.
    setPendingIds((current) => (current === next ? null : current));
  }

  function handleDrop() {
    if (!pendingIds) return;
    if (ids.every((id, i) => id === tasks[i].id)) setPendingIds(null);
    else save(ids);
  }

  function handleMove(task: Task, offset: -1 | 1) {
    const from = ids.indexOf(task.id);
    const to = from + offset;
    if (to < 0 || to >= ids.length) return;
    const next = [...ids];
    [next[from], next[to]] = [next[to], next[from]];
    setMessage(`${task.name} moved to position ${to + 1} of ${ids.length}`);
    save(next);
  }

  return (
    <>
      <Reorder.Group
        as="div"
        axis="y"
        values={ids}
        onReorder={setPendingIds}
        className="divide-y overflow-hidden rounded-2xl border bg-card"
      >
        {ordered.map((task) => (
          <SortableRow
            key={task.id}
            task={task}
            canMove={ordered.length > 1}
            onDrop={handleDrop}
            onMove={(offset) => handleMove(task, offset)}
          >
            {renderTask(task)}
          </SortableRow>
        ))}
      </Reorder.Group>
      <p aria-live="polite" className="sr-only">
        {message}
      </p>
      {failed && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          Couldn&apos;t save the new order. Please try again.
        </p>
      )}
    </>
  );
}

function SortableRow({
  task,
  canMove,
  onDrop,
  onMove,
  children,
}: {
  task: Task;
  canMove: boolean;
  onDrop: () => void;
  onMove: (offset: -1 | 1) => void;
  children: ReactNode;
}) {
  const controls = useDragControls();
  const [dragging, setDragging] = useState(false);

  return (
    <Reorder.Item
      as="div"
      value={task.id}
      // Only the handle drags, so the page still scrolls and buttons still tap.
      dragListener={false}
      dragControls={controls}
      onDragStart={() => setDragging(true)}
      onDragEnd={() => {
        setDragging(false);
        onDrop();
      }}
      className={cn("relative flex items-center bg-card", dragging && "shadow-lg")}
    >
      {canMove && (
        <button
          type="button"
          aria-label={`Reorder ${task.name}. Drag, or use the up and down arrow keys.`}
          title="Drag to reorder"
          onPointerDown={(e) => controls.start(e)}
          onKeyDown={(e) => {
            if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
            e.preventDefault();
            onMove(e.key === "ArrowUp" ? -1 : 1);
          }}
          className={cn(
            "flex w-10 shrink-0 touch-none select-none items-center justify-center self-stretch text-muted-foreground transition-colors hover:text-foreground",
            dragging ? "cursor-grabbing" : "cursor-grab"
          )}
        >
          <GripVertical className="h-5 w-5" aria-hidden />
        </button>
      )}
      <div className="min-w-0 flex-1">{children}</div>
    </Reorder.Item>
  );
}
