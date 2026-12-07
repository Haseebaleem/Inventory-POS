import { useLocation } from "react-router";
import { CircleHelp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { findTour } from "./tours";
import { setToursOff, useTourStore } from "./tour.store";

/** "?" in the top bar: replays this page's tour. */
export function TourButton() {
  const { pathname } = useLocation();
  const start = useTourStore((s) => s.start);
  const tour = findTour(pathname);
  if (!tour) return null;
  return (
    <Tooltip content={"Show me around this page"}>
      <Button
        variant="ghost"
        size="icon"
        data-tour="help"
        aria-label={"Show me around this page"}
        onClick={() => {
          setToursOff(false);
          start(tour);
        }}
      >
        <CircleHelp />
      </Button>
    </Tooltip>
  );
}
