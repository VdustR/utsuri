import { describe, expect, test } from "bun:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Button, Input } from "../src/index.tsx";

describe("Utsuri agent attribute contracts", () => {
  test("Input automatically marks password and sensitive autocomplete fields as data-agent-secret", () => {
    const pw = renderToStaticMarkup(<Input type="password" aria-label="API Key" />);
    expect(pw).toContain("data-agent-secret");

    const otp = renderToStaticMarkup(
      <Input type="text" autoComplete="one-time-code" aria-label="2FA code" />,
    );
    expect(otp).toContain("data-agent-secret");

    const plain = renderToStaticMarkup(<Input type="text" aria-label="Workspace name" />);
    expect(plain).not.toContain("data-agent-secret");
  });

  test("boolean data-agent-* flags never emit literal 'false' attributes", () => {
    const html = renderToStaticMarkup(
      <Button data-agent-hidden={false} data-agent-secret={false} data-agent-confirm="Deletes workspace">
        Delete
      </Button>,
    );
    expect(html).not.toContain("data-agent-hidden");
    expect(html).not.toContain("data-agent-secret");
    expect(html).toContain('data-agent-confirm="Deletes workspace"');
  });
});
