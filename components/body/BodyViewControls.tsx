import { RotateCcw, ZoomIn, ZoomOut, Rotate3D } from "lucide-react";
export type ViewCommand = "front" | "back" | "reset" | "zoomIn" | "zoomOut";
export function BodyViewControls({
  view,
  onCommand,
}: {
  view: string;
  onCommand: (command: ViewCommand) => void;
}) {
  return (
    <div className="body-view-controls">
      <div className="view-segment">
        <button
          aria-pressed={view === "front"}
          onClick={() => onCommand("front")}
        >
          앞면
        </button>
        <button
          aria-pressed={view === "back"}
          onClick={() => onCommand("back")}
        >
          뒷면
        </button>
      </div>
      <span className="control-divider" />
      <button
        className="icon-button"
        title="확대"
        aria-label="확대"
        onClick={() => onCommand("zoomIn")}
      >
        <ZoomIn size={18} />
      </button>
      <button
        className="icon-button"
        title="축소"
        aria-label="축소"
        onClick={() => onCommand("zoomOut")}
      >
        <ZoomOut size={18} />
      </button>
      <span className="control-divider" />
      <button
        className="icon-button"
        title="시점 초기화"
        aria-label="시점 초기화"
        onClick={() => onCommand("reset")}
      >
        <RotateCcw size={17} />
      </button>
      <Rotate3D className="control-decoration" size={16} />
    </div>
  );
}
