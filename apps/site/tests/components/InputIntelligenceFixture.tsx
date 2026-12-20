import { useRef, useState } from "react";
import {
  Button,
  Card,
  ComposerInput,
  CopyButton,
  Icon,
  SearchInput,
  Swap,
  TagInput,
  countGraphemes,
  insertComposerText,
} from "utsuri";

const locations = [
  ["台北", "Taipei"],
  ["東京", "Tokyo"],
  ["서울", "Seoul"],
  ["القاهرة", "Cairo"],
];
const sample = "台北\nDesign\tCafé\nCafe\u0301\nResearch, UX";

function Directory() {
  const [filter, setFilter] = useState("");
  const [composing, setComposing] = useState(false);
  const matches = locations.filter((parts) =>
    parts.join(" ").toLowerCase().includes(filter.trim().toLowerCase()),
  );
  return (
    <Card>
      <h2 className="ut-display">Find a studio</h2>
      <p>Try entering 台北 with an input method. The list waits until you accept the characters.</p>
      <div className="ut-input-group">
        <span className="ut-input-adornment">
          <Icon name="magnifying-glass" size="sm" />
        </span>
        <SearchInput
          aria-label="Find a studio"
          value={filter}
          onValueChange={setFilter}
          dir="auto"
          onCompositionStart={() => setComposing(true)}
          onCompositionEnd={() => setComposing(false)}
          onBlur={() => setComposing(false)}
          placeholder="City or local name"
        />
      </div>
      <div className="input-readout">
        <output>{composing ? "Composing" : "Ready"}</output>
        <span>
          {matches.length} of {locations.length}
        </span>
      </div>
      <ul aria-label="Matching studios">
        {matches.map(([local, city]) => (
          <li key={city}>
            <bdi>{local}</bdi>
            <span>{city}</span>
          </li>
        ))}
        {!matches.length && <li>No matches. Try a shorter name.</li>}
      </ul>
    </Card>
  );
}

function Message() {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("Meet at the studio at 10:00.");
  const [sent, setSent] = useState("");
  const [selected, setSelected] = useState(0);
  const count = countGraphemes(text);
  return (
    <Card>
      <h2 className="ut-display">Edit a message</h2>
      <p>Select “the studio” and insert a city. Enter sends locally. Shift+Enter adds a line.</p>
      <form
        className="ut-composer"
        onSubmit={(event) => {
          event.preventDefault();
          if (!text.trim()) return;
          setSent(text);
          setText("");
          setSelected(0);
          ref.current?.focus();
        }}
      >
        <ComposerInput
          ref={ref}
          aria-label="Studio message"
          value={text}
          rows={3}
          dir="auto"
          onChange={(event) => {
            setText(event.currentTarget.value);
            setSelected(0);
          }}
          onSelect={(event) => {
            const field = event.currentTarget;
            setSelected(countGraphemes(field.value.slice(field.selectionStart, field.selectionEnd)));
          }}
        />
        <div className="site-row">
          {["台北", "東京", "👩🏽‍💻"].map((token) => (
            <Button
              key={token}
              variant="ghost"
              aria-label={`Insert ${token}`}
              onClick={() => insertComposerText(ref.current, token, setText)}
            >
              {token}
            </Button>
          ))}
          <Button variant="primary" type="submit" disabled={!text.trim()}>
            Send
          </Button>
        </div>
      </form>
      <div className="input-readout">
        <span>
          {count} {count === 1 ? "character" : "characters"}
        </span>
        <span>{selected} selected</span>
      </div>
      <div className="input-delivery">
        <strong>Last message</strong>
        <output dir="auto">{sent || "Nothing sent yet"}</output>
      </div>
    </Card>
  );
}

function ImportTags() {
  const [tags, setTags] = useState(["Design"]);
  return (
    <Card>
      <h2 className="ut-display">Paste a list</h2>
      <div className="input-columns">
        <div className="input-source">
          <p>
            Copy this sample and paste into the empty field. Tabs and line breaks separate tags. Commas stay
            in the name.
          </p>
          <div className="input-readout">
            <span>Sample rows</span>
            <CopyButton value={sample} label="Copy sample" />
          </div>
          <pre dir="auto">{sample}</pre>
        </div>
        <div>
          <TagInput value={tags} onValueChange={setTags} label="Studio tags" name="studio-tags" />
          <output className="ut-muted">
            <Swap reserve={["4 unique tags"]}>
              {tags.length} unique {tags.length === 1 ? "tag" : "tags"}
            </Swap>
          </output>
        </div>
      </div>
    </Card>
  );
}

export function InputIntelligenceFixture() {
  return (
    <div className="input-fixture">
      <header>
        <h1 className="ut-display">Input intelligence</h1>
        <p>Try composing, replacing a selection and pasting a list. Your edits stay on this page.</p>
      </header>
      <div className="input-columns">
        <Directory />
        <Message />
      </div>
      <ImportTags />
      <a href="/foundations#input-intelligence">Input guidelines</a>
    </div>
  );
}
