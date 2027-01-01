import { useState } from "react";
import { Calendar, DatePicker, ToggleGroup } from "utsuri";

export function ComponentLiveDemo() {
  const [mode, setMode] = useState("range");
  const [picked, setPicked] = useState<string | null>("2028-02-14");
  const shared = {
    name: "dates",
    label: "Schedule",
    min: "2027-01-01",
    max: "2030-12-31",
    events: {
      "2028-02-14": ["09:30 · Design review", "14:00 · Accessibility workshop"],
      "2028-02-15": ["10:00 · Component critique"],
      "2028-02-29": ["16:00 · Release notes"],
    },
    defaultFocusedDate: "2028-02-14",
    isDateUnavailable: (date: string) => date === "2028-02-22",
  };
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 20,
        width: "min(100%, 22rem)",
        marginInline: "auto",
      }}
    >
      <form className="ut-field" style={{ gap: 14 }}>
        <ToggleGroup
          label="Selection"
          value={[mode]}
          onValueChange={(keys) => setMode(keys[0] ?? mode)}
          options={["single", "multiple", "range"].map((value) => ({
            value,
            label: value[0]?.toUpperCase() + value.slice(1),
          }))}
        />
        {mode === "range" ? (
          <Calendar {...shared} mode="range" defaultValue={{ start: "2028-02-14", end: "2028-02-18" }} />
        ) : mode === "multiple" ? (
          <Calendar {...shared} mode="multiple" defaultValue={["2028-02-14", "2028-02-18"]} />
        ) : (
          <Calendar {...shared} defaultValue="2028-02-14" />
        )}
        <span className="ut-field-hint">February 22 is unavailable.</span>
      </form>
      <DatePicker
        name="releaseDate"
        label="Release date (DatePicker)"
        value={picked}
        onValueChange={setPicked}
        minValue="2027-01-01"
        maxValue="2030-12-31"
        isDateUnavailable={(date) => date === "2028-02-22"}
      />
    </div>
  );
}
