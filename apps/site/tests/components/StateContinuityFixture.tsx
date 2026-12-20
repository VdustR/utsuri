import { useState } from "react";
import {
  countGraphemes,
  Accordion,
  AlertDialog,
  Swap,
  Button,
  Card,
  Checkbox,
  Collapsible,
  DataTable,
  SegmentedControl,
  Tabs,
  useScopedState,
  type ColumnDef,
} from "utsuri";

const projects = [
  { value: "studio", label: "Studio" },
  { value: "press", label: "Press" },
] as const;
type Project = (typeof projects)[number]["value"];
type Proof = { id: number; name: string; owner: string };
const columns: ColumnDef<Proof>[] = [
  { accessorKey: "name", header: "Proof" },
  { accessorKey: "owner", header: "Owner" },
];
function proofs(name: string) {
  return ["Cover", "Index", "Caption", "Grid", "Title", "Credits", "Frontispiece", "Colophon"].map(
    (label, id) => ({ id, name: name + " " + label, owner: id % 2 ? "Ren" : "Mika" }),
  );
}
const rows = { studio: proofs("Studio"), press: proofs("Press") };

function Workspace() {
  const [project, setProject] = useState<Project>("studio");
  const [draft, setDraft, discard] = useScopedState(project, "");
  const [cleared, remember, forget] = useScopedState(project, "");
  const [tab, setTab] = useScopedState(project, "notes");
  const [expanded, setExpanded] = useScopedState<string[]>(project, []);
  const [verified, setVerified] = useScopedState(project, false);
  const [open, setOpen] = useScopedState(project, false);

  return (
    <>
      <SegmentedControl aria-label="Project" options={projects} value={project} onValueChange={setProject} />
      <div className="state-workspace">
        <Card>
          <h2 className="ut-display">Review notebook</h2>
          <Tabs
            keepMounted
            aria-label="Review notebook"
            value={tab}
            onValueChange={setTab}
            items={[
              {
                value: "notes",
                label: "Draft",
                content: (
                  <>
                    <label className="ut-field">
                      Review notes
                      <textarea
                        key={project}
                        className="ut-textarea"
                        rows={4}
                        value={draft}
                        autoComplete="off"
                        placeholder="Try a wider margin on the cover…"
                        onChange={(e) => {
                          forget();
                          setDraft(e.target.value);
                        }}
                      />
                    </label>
                    <div className="state-actions">
                      <span className="ut-mono ut-muted">{countGraphemes(draft)} characters</span>
                      <Button
                        variant="ghost"
                        disabled={!draft && !cleared}
                        focusableWhenDisabled
                        onClick={() => {
                          if (cleared) {
                            setDraft(cleared);
                            forget();
                          } else {
                            remember(draft);
                            discard();
                          }
                        }}
                      >
                        <Swap
                          stateKey={Boolean(cleared)}
                          labels={{ true: "Undo clear", false: "Clear draft" }}
                        />
                      </Button>
                    </div>
                  </>
                ),
              },
              {
                value: "checks",
                label: "Checklist",
                content: (
                  <Accordion
                    keepMounted
                    variant="flush"
                    value={expanded}
                    onValueChange={setExpanded}
                    items={[
                      {
                        value: "print",
                        title: "Print review",
                        content: (
                          <Checkbox
                            checked={verified}
                            onCheckedChange={setVerified}
                            label="Margins checked"
                          />
                        ),
                      },
                    ]}
                  />
                ),
              },
            ]}
          />
          <Collapsible keepMounted open={open} onOpenChange={setOpen} trigger="Review guide">
            <p>Check the trim size and margins before marking a proof ready for print.</p>
          </Collapsible>
        </Card>
        <Card>
          <h2 className="ut-display">Proof queue</h2>
          <DataTable
            viewKey={project}
            data={rows[project]}
            columns={columns}
            pageSize={4}
            selectable
            searchPlaceholder="Filter proofs"
          />
        </Card>
      </div>
    </>
  );
}

export function StateContinuityFixture() {
  const [session, reset] = useState(0);
  return (
    <div className="state-fixture">
      <header>
        <h1 className="ut-display">State continuity</h1>
        <p>
          Write a note in Studio, filter the queue by Mika and select a proof. Switch to Press, then return to
          Studio.
        </p>
      </header>
      <Workspace key={session} />
      <footer>
        <p>
          Each project remembers its own changes until you reload or reset this example.{" "}
          <a href="/foundations#state-continuity">Design guidelines</a>
        </p>
        <AlertDialog
          trigger="Reset both projects"
          title="Reset both projects?"
          description="Studio and Press will lose their notes, checklists and table settings."
          confirmLabel="Reset projects"
          confirmVariant="danger"
          onConfirm={() => reset((n) => n + 1)}
        />
      </footer>
    </div>
  );
}
