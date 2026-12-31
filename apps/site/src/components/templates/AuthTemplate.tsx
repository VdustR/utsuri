import React, { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  CopyButton,
  Divider,
  Field,
  FlowView,
  Form,
  Icon,
  InlineFeedback,
  Input,
  OTPField,
  PasswordInput,
  Skeleton,
  Swap,
  useActionFeedback,
  type IconName,
} from "utsuri";

const DEMO_EMAIL = "mika@example.com";
const DEMO_PASSWORD = "quiet-frame";
const DEMO_CODES = ["482913", "305718", "917264"];
const RESEND_MS = 15_000;
const PROVIDERS = [
  { id: "northwind", name: "Northwind ID" },
  { id: "lantern", name: "Lantern" },
  { id: "harbor", name: "Harbor Workspace" },
] as const;
type Provider = (typeof PROVIDERS)[number];

// Depth sets the travel direction between steps. Light is the sun's place on its arc, from 0 to 4.
const STEPS = {
  start: { depth: 0, light: 0 },
  providers: { depth: 1, light: 1 },
  consent: { depth: 2, light: 2 },
  methods: { depth: 1, light: 1 },
  password: { depth: 2, light: 2 },
  forgot: { depth: 3, light: 2 },
  reset: { depth: 4, light: 3 },
  renew: { depth: 5, light: 3 },
  link: { depth: 2, light: 2 },
  code: { depth: 2, light: 2 },
  passkey: { depth: 1, light: 2 },
  "passkey-canceled": { depth: 1, light: 1 },
  "passkey-unavailable": { depth: 1, light: 1 },
  done: { depth: 6, light: 4 },
} as const;
type Step = keyof typeof STEPS;

type Channel = "link" | "reset" | "code";
type Message = { serial: number; expired: boolean };
type Outbox = Record<Channel, { message?: Message; resendAt: number }>;
const EMPTY_OUTBOX: Outbox = { link: { resendAt: 0 }, reset: { resendAt: 0 }, code: { resendAt: 0 } };

/** An answer from the service that belongs to the field, unlike a request that never arrived. */
class Rejection extends Error {}

function pause(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

function useSecondsUntil(time: number) {
  const [seconds, setSeconds] = useState(() => Math.max(0, Math.ceil((time - Date.now()) / 1000)));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    // Read the clock on every tick so a background tab cannot stretch the wait.
    const tick = () => {
      const remaining = Math.max(0, time - Date.now());
      setSeconds(Math.ceil(remaining / 1000));
      if (remaining) timer = setTimeout(tick, remaining % 1000 || 1000);
    };
    tick();
    return () => clearTimeout(timer);
  }, [time]);
  return seconds;
}

function useRequest() {
  const { run, clear, phase, message, pending } = useActionFeedback();
  const [rejected, setRejected] = useState(false);
  const failNext = useRef(false);
  const [failing, setFailing] = useState(false);
  const simulateFailure = useCallback((next: boolean) => {
    failNext.current = next;
    setFailing(next);
  }, []);
  const send = useCallback(
    (labels: { pending: string; success?: string }, answer?: () => void) =>
      run(
        async (signal) => {
          await pause(800, signal);
          if (failNext.current) {
            simulateFailure(false);
            throw new Error("The demo request failed. Try again.");
          }
          answer?.();
        },
        {
          pending: labels.pending,
          success: labels.success ?? "",
          error: (reason) => {
            setRejected(reason instanceof Rejection);
            return reason instanceof Error ? reason.message : "Try again.";
          },
        },
      ),
    [run, simulateFailure],
  );
  const failed = phase === "error";
  return {
    send,
    clear,
    pending,
    failing,
    simulateFailure,
    failed: failed && !rejected,
    fieldError: failed && rejected ? message : undefined,
    status: failed && rejected ? "" : message,
  };
}

type Request = ReturnType<typeof useRequest>;

function Status({ request }: { request: Request }) {
  return <InlineFeedback error={request.failed}>{request.status}</InlineFeedback>;
}

/** The sun climbs one arc and lights its reflection. The last position completes the Utsuri mark. */
function Reflection({ step, busy }: { step: Step; busy: boolean }) {
  return (
    <div
      className="auth-scene"
      data-light={STEPS[step].light}
      data-busy={busy || undefined}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32">
        <defs>
          <clipPath id="auth-dome">
            <path d="M1 15a15 15 0 0 1 30 0H1Z" />
          </clipPath>
          <clipPath id="auth-water">
            <path d="M1 17h30l-.6 2.8H1.6ZM2.4 22h27.2l-1.9 3H4.3ZM6.4 27h19.2A15 15 0 0 1 6.4 27Z" />
          </clipPath>
        </defs>
        <path className="auth-ink" d="M1 15a15 15 0 0 1 30 0H1Z" />
        <g clipPath="url(#auth-dome)">
          <circle className="auth-sun" r="4" />
        </g>
        <g className="auth-ink auth-water">
          <path d="M1 17h30l-.6 2.8H1.6Z" />
          <path d="M2.4 22h27.2l-1.9 3H4.3Z" />
          <path d="M6.4 27h19.2A15 15 0 0 1 6.4 27Z" />
        </g>
        <g clipPath="url(#auth-water)">
          <g className="auth-glint">
            <rect x="-3.4" y="17" width="6.8" height="2.8" rx="1.4" />
            <rect x="-2.3" y="22" width="4.6" height="3" rx="1.5" />
            <rect x="-1.2" y="27" width="2.4" height="3" rx="1.2" />
          </g>
        </g>
      </svg>
    </div>
  );
}

function Choice({
  icon,
  hint,
  children,
  ...props
}: { icon: IconName; hint?: string } & React.ComponentProps<typeof Button>) {
  return (
    <Button className="auth-choice" {...props}>
      <span className="auth-choice-label">
        <Icon name={icon} />
        <span>
          <span>{children}</span>
          {hint && <small>{hint}</small>}
        </span>
        <Icon name="caret-right" size="sm" />
      </span>
    </Button>
  );
}

function Resend({ at, noun, busy, onSend }: { at: number; noun: string; busy: boolean; onSend: () => void }) {
  const seconds = useSecondsUntil(at);
  const ready = `Send a new ${noun}`;
  return (
    <Button disabled={busy || seconds > 0} focusableWhenDisabled onClick={onSend}>
      <Swap reserve={[ready, `New ${noun} in 00 s`]}>
        {seconds > 0 ? `New ${noun} in ${seconds} s` : ready}
      </Swap>
    </Button>
  );
}

function Inbox({
  label,
  sender,
  message,
  pending,
  children,
}: {
  label: string;
  sender: string;
  message?: Message;
  pending: boolean;
  children: ReactNode;
}) {
  return (
    <section className="auth-inbox" aria-label={label} aria-busy={pending}>
      <div className="auth-inbox-bar">
        <span>{label}</span>
        <Badge>Simulated</Badge>
      </div>
      <div className="auth-inbox-body">
        {/* The placeholder is the message itself, so its arrival cannot move the controls below. */}
        <div
          className="auth-message"
          key={message?.serial ?? "waiting"}
          data-empty={message || pending ? undefined : ""}
        >
          <Skeleton loading={!message}>
            <strong>{sender}</strong>
          </Skeleton>
          {children}
        </div>
        {!message && !pending && <span>No messages yet.</span>}
      </div>
    </section>
  );
}

function StartView({
  ready,
  email,
  onContinue,
  go,
}: {
  ready: boolean;
  email: string;
  onContinue: (email: string) => void;
  go: (step: Step) => void;
}) {
  return (
    <>
      <Form
        className="auth-form"
        onFormSubmit={(values) => onContinue(String(values.email).trim().toLowerCase())}
      >
        <Field
          label="Email"
          name="email"
          description="Use the sample or any example.com address."
          error="Enter an address that ends in @example.com."
          validate={(value) =>
            /^[^\s@]+@example\.com$/i.test(String(value).trim())
              ? null
              : "Enter an address that ends in @example.com."
          }
        >
          <Input
            type="text"
            disabled={!ready}
            inputMode="email"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            defaultValue={email}
            data-flow-focus
          />
        </Field>
        <Button type="submit" variant="primary" disabled={!ready} data-flow-return="methods">
          Continue
        </Button>
      </Form>
      <Divider label="or" />
      <div className="auth-stack">
        <Choice icon="fingerprint" data-flow-return="passkey" onClick={() => go("passkey")}>
          Use a passkey
        </Choice>
        <Choice icon="user-circle" data-flow-return="providers" onClick={() => go("providers")}>
          Use a connected account
        </Choice>
      </div>
    </>
  );
}

function PasswordView({
  request,
  onSubmit,
  onForgot,
}: {
  request: Request;
  onSubmit: (password: string) => Promise<boolean>;
  onForgot: () => void;
}) {
  const input = useRef<HTMLDivElement>(null);
  return (
    <Form
      className="auth-form"
      onFormSubmit={async (values) => {
        if (request.pending) return;
        const accepted = await onSubmit(String(values.password));
        if (!accepted && input.current?.closest("form")?.matches(":focus-within")) {
          input.current.querySelector("input")?.select();
        }
      }}
    >
      <div ref={input} data-flow-focus>
        <Field
          label="Password"
          name="password"
          description={
            <>
              The demo password is <code>{DEMO_PASSWORD}</code>.
            </>
          }
          reserveErrorSpace
          invalid={Boolean(request.fieldError)}
          error={request.fieldError ?? "Enter the demo password."}
        >
          <PasswordInput
            autoComplete="off"
            readOnly={request.pending}
            required
            onChange={() => {
              if (request.fieldError) request.clear();
            }}
          />
        </Field>
      </div>
      <div className="auth-actions">
        <Button type="submit" variant="primary" pending={request.pending}>
          <Swap stateKey={request.pending} labels={{ true: "Checking…", false: "Sign in" }} />
        </Button>
        <Button variant="ghost" data-flow-return="forgot reset renew" onClick={onForgot}>
          Forgot password?
        </Button>
      </div>
      <Status request={request} />
    </Form>
  );
}

function MailView({
  channel,
  request,
  outbox,
  onSend,
  onOpen,
  onExpire,
}: {
  channel: "link" | "reset";
  request: Request;
  outbox: Outbox[Channel];
  onSend: () => void;
  onOpen: () => void;
  onExpire: () => void;
}) {
  const { message, resendAt } = outbox;
  return (
    <>
      <Inbox label="Demo inbox" sender="Utsuri Studio" message={message} pending={request.pending}>
        <Skeleton loading={!message}>
          {channel === "link" ? "Use this link to sign in." : "Use this link to choose a new password."}
        </Skeleton>
        <Skeleton loading={!message}>
          {message?.expired ? "It has expired." : "It works for 10 minutes."}
        </Skeleton>
        <Skeleton loading={!message}>
          <span className="auth-actions">
            <Button variant="primary" pending={Boolean(message) && request.pending} onClick={onOpen}>
              {channel === "link" ? "Open sign-in link" : "Open reset link"}
            </Button>
            <Button
              variant="ghost"
              disabled={message?.expired || request.pending}
              focusableWhenDisabled
              onClick={onExpire}
            >
              Skip 10 minutes
            </Button>
          </span>
        </Skeleton>
      </Inbox>
      <div className="auth-stack">
        <InlineFeedback error={request.failed || Boolean(request.fieldError)}>
          {request.fieldError || request.status || (message?.expired && "Link expired. Send a new one.")}
        </InlineFeedback>
        <Resend at={resendAt} noun="link" busy={request.pending} onSend={onSend} />
      </div>
    </>
  );
}

function CodeView({
  request,
  outbox,
  onSend,
  onVerify,
}: {
  request: Request;
  outbox: Outbox[Channel];
  onSend: () => void;
  onVerify: (code: string) => Promise<boolean>;
}) {
  const [code, setCode] = useState("");
  const field = useRef<HTMLDivElement>(null);
  const { message, resendAt } = outbox;
  const current = message ? DEMO_CODES[message.serial % DEMO_CODES.length]! : "000000";
  const verify = async (value: string) => {
    if (!message || request.pending) return;
    if (await onVerify(value)) return;
    setCode("");
    if (field.current?.closest("form")?.matches(":focus-within")) {
      field.current.querySelector<HTMLInputElement>("input")?.focus();
    }
  };
  return (
    <>
      <Inbox label="Demo messages" sender="Utsuri Studio" message={message} pending={request.pending}>
        <div className="auth-code">
          <Skeleton loading={!message}>
            Your code is <code>{current}</code>
          </Skeleton>
          <Skeleton loading={!message}>
            <CopyButton value={current} label="Copy code" />
          </Skeleton>
        </div>
      </Inbox>
      <form
        className="auth-form"
        onSubmit={(event) => {
          event.preventDefault();
          void verify(code);
        }}
      >
        <div ref={field}>
          <OTPField
            label="6-digit code"
            autoComplete="off"
            value={code}
            readOnly={!message || request.pending}
            error={request.fieldError}
            reserveErrorSpace
            onValueChange={(value) => {
              setCode(value);
              if (request.fieldError) request.clear();
            }}
            onValueComplete={(value) => void verify(value)}
          />
        </div>
        <div className="auth-actions">
          <Button type="submit" variant="primary" disabled={!message} pending={request.pending}>
            Verify code
          </Button>
          <Resend
            at={resendAt}
            noun="code"
            busy={request.pending}
            onSend={() => {
              setCode("");
              onSend();
            }}
          />
        </div>
        <Status request={request} />
      </form>
    </>
  );
}

export function AuthTemplate() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const request = useRequest();
  const { send, clear } = request;
  const [step, setStep] = useState<Step>("start");
  const [email, setEmail] = useState(DEMO_EMAIL);
  const [visit, setVisit] = useState(0);
  const clickVisit = useRef(0);
  const [provider, setProvider] = useState<Provider>(PROVIDERS[0]);
  const [notice, setNotice] = useState<string>();
  const [method, setMethod] = useState("");
  const [outbox, setOutbox] = useState(EMPTY_OUTBOX);

  const go = (next: Step, message?: string) => {
    clear();
    setNotice(message);
    setStep(next);
    setVisit((previous) => previous + 1);
  };
  const finish = (used: string) => {
    if (step === "consent" || step === "passkey") setEmail(DEMO_EMAIL);
    setMethod(used);
    go("done");
  };
  const attempt = async (pending: string, used: string, answer?: () => void) => {
    const accepted = await send({ pending }, answer);
    if (accepted) finish(used);
    return accepted;
  };

  const deliver = async (channel: Channel) => {
    const arrived = await send({
      pending: "Sending…",
      success: channel === "code" ? "A new code arrived." : "A new link arrived.",
    });
    if (!arrived) return;
    setOutbox((all) => ({
      ...all,
      [channel]: {
        message: { serial: (all[channel].message?.serial ?? -1) + 1, expired: false },
        resendAt: Date.now() + RESEND_MS,
      },
    }));
  };
  const openChannel = (channel: Channel) => {
    go(channel);
    const { message } = outbox[channel];
    if (!message || message.expired) void deliver(channel);
  };
  const expire = (channel: Channel) => {
    clear();
    setOutbox((all) => ({
      ...all,
      [channel]: { message: { ...all[channel].message!, expired: true }, resendAt: 0 },
    }));
  };
  const checkLink = (channel: Channel) => () => {
    if (outbox[channel].message?.expired) throw new Rejection("This link expired. Send a new one.");
  };

  const mail = (channel: "link" | "reset", onOpen: () => void) => (
    <MailView
      channel={channel}
      request={request}
      outbox={outbox[channel]}
      onSend={() => void deliver(channel)}
      onExpire={() => expire(channel)}
      onOpen={onOpen}
    />
  );

  const views: Record<
    Step,
    () => { title: string; description?: ReactNode; back?: Step; content: ReactNode }
  > = {
    start: () => ({
      title: "Sign in to Utsuri Studio",
      description: notice,
      content: (
        <StartView
          ready={ready}
          email={email}
          go={go}
          onContinue={(value) => {
            if (value !== email) setOutbox(EMPTY_OUTBOX);
            setEmail(value);
            go("methods");
          }}
        />
      ),
    }),
    methods: () => ({
      title: "Choose how to sign in",
      description: `Signing in as ${email}`,
      back: "start",
      content: (
        <div className="auth-stack">
          <Choice icon="password" data-flow-return="password" onClick={() => go("password")}>
            Enter your password
          </Choice>
          <Choice icon="envelope-simple" data-flow-return="link" onClick={() => openChannel("link")}>
            Get a link by email
          </Choice>
          <Choice
            icon="device-mobile"
            hint="Number ending in 0142"
            data-flow-return="code"
            onClick={() => openChannel("code")}
          >
            Get a code by text
          </Choice>
        </div>
      ),
    }),
    password: () => ({
      title: "Enter your password",
      description: `Signing in as ${email}`,
      back: "methods",
      content: (
        <PasswordView
          request={request}
          onForgot={() => go("forgot")}
          onSubmit={(password) =>
            attempt("Checking your password…", "your password", () => {
              if (password !== DEMO_PASSWORD) throw new Rejection("That password doesn't match. Try again.");
            })
          }
        />
      ),
    }),
    forgot: () => ({
      title: "Reset your password",
      description: `We'll put a reset link for ${email} in the demo inbox.`,
      back: "password",
      content: (
        <div className="auth-actions">
          <Button variant="primary" data-flow-focus onClick={() => openChannel("reset")}>
            Send reset link
          </Button>
        </div>
      ),
    }),
    reset: () => ({
      title: "Check the demo inbox",
      description: `A reset link for ${email}. No real email is sent.`,
      back: "password",
      content: mail("reset", async () => {
        if (await send({ pending: "Opening the link…" }, checkLink("reset"))) go("renew");
      }),
    }),
    renew: () => ({
      title: "Choose a new password",
      description: "Make one up. Don't type a password you use elsewhere.",
      back: "password",
      content: (
        <Form
          className="auth-form"
          onFormSubmit={async () => {
            if (request.pending) return;
            if (await attempt("Saving…", "your new password")) setOutbox(EMPTY_OUTBOX);
          }}
        >
          <Field
            label="New password"
            name="password"
            description="The demo checks the length, then forgets it."
            reserveErrorSpace
            error="Use at least 8 characters."
            validate={(value) => (String(value).length < 8 ? "Use at least 8 characters." : null)}
          >
            <PasswordInput autoComplete="off" readOnly={request.pending} data-flow-focus />
          </Field>
          <div className="auth-actions">
            <Button type="submit" variant="primary" pending={request.pending}>
              <Swap stateKey={request.pending} labels={{ true: "Saving…", false: "Save and sign in" }} />
            </Button>
          </div>
          <Status request={request} />
        </Form>
      ),
    }),
    link: () => ({
      title: "Check the demo inbox",
      description: `A sign-in link for ${email}. No real email is sent.`,
      back: "methods",
      content: mail("link", () => void attempt("Opening the link…", "an email link", checkLink("link"))),
    }),
    code: () => ({
      title: "Enter the code",
      description: "Sent to the number ending in 0142. No real text is sent.",
      back: "methods",
      content: (
        <CodeView
          request={request}
          outbox={outbox.code}
          onSend={() => void deliver("code")}
          onVerify={(code) =>
            attempt("Checking the code…", "a text code", () => {
              const serial = outbox.code.message?.serial ?? -1;
              if (serial >= 0 && code === DEMO_CODES[serial % DEMO_CODES.length]) return;
              const replaced = DEMO_CODES.slice(0, Math.max(0, serial)).includes(code);
              throw new Rejection(
                replaced ? "A newer code replaced this one." : "That code doesn't match. Try again.",
              );
            })
          }
        />
      ),
    }),
    providers: () => ({
      title: "Choose a connected account",
      description: notice ?? "These providers are fictional.",
      back: "start",
      content: (
        <div className="auth-stack">
          {PROVIDERS.map((item) => (
            <Choice
              key={item.id}
              icon="user-circle"
              data-flow-return={item.id === provider.id ? "consent" : undefined}
              onClick={() => {
                setProvider(item);
                go("consent");
              }}
            >
              {item.name}
            </Choice>
          ))}
        </div>
      ),
    }),
    consent: () => ({
      title: `Continue with ${provider.name}?`,
      description: "This step stands in for the provider's own page. No account is contacted.",
      back: "providers",
      content: (
        <>
          <div className="auth-panel">
            <strong>Utsuri Studio would receive</strong>
            <ul>
              <li>Your name, Mika Hoshino</li>
              <li>Your email, {DEMO_EMAIL}</li>
            </ul>
          </div>
          <div className="auth-stack">
            <div className="auth-actions">
              <Button
                variant="primary"
                pending={request.pending}
                onClick={() => void attempt("Connecting…", provider.name)}
              >
                <Swap stateKey={request.pending} labels={{ true: "Connecting…", false: "Allow" }} />
              </Button>
              <Button onClick={() => go("providers", `You canceled ${provider.name}. Nothing was shared.`)}>
                Cancel
              </Button>
            </div>
            <Status request={request} />
          </div>
        </>
      ),
    }),
    passkey: () => ({
      title: "Use your passkey",
      description: "Your device would ask you now. This demo never contacts it.",
      back: "start",
      content: (
        <>
          <div className="auth-panel auth-wait">
            <Icon name="fingerprint" size={40} />
            <span role="status">
              <Swap
                stateKey={request.pending}
                labels={{ true: "Checking your passkey…", false: "Waiting for your device…" }}
              />
            </span>
          </div>
          <div className="auth-stack">
            <div className="auth-actions" role="group" aria-label="Simulate the device response">
              <Button
                variant="primary"
                pending={request.pending}
                onClick={() => void attempt("", "a passkey")}
              >
                Approve
              </Button>
              <Button onClick={() => go("passkey-canceled")}>Cancel</Button>
              <Button variant="ghost" onClick={() => go("passkey-unavailable")}>
                No passkey found
              </Button>
            </div>
            <Status request={request} />
          </div>
        </>
      ),
    }),
    "passkey-canceled": () => ({
      title: "Passkey request canceled",
      description: "You're still signed out. Try again or use your email.",
      back: "start",
      content: (
        <div className="auth-actions">
          <Button variant="primary" data-flow-focus onClick={() => go("passkey")}>
            Try again
          </Button>
          <Button onClick={() => go("start")}>Use email instead</Button>
        </div>
      ),
    }),
    "passkey-unavailable": () => ({
      title: "No passkey on this device",
      description: "Sign in another way. You can add a passkey to this device later.",
      back: "start",
      content: (
        <div className="auth-actions">
          <Button variant="primary" data-flow-focus onClick={() => go("start")}>
            Use email instead
          </Button>
          <Button onClick={() => go("providers")}>Use a connected account</Button>
        </div>
      ),
    }),
    done: () => ({
      title: "Welcome back, Mika",
      description: `You signed in with ${method}.`,
      content: (
        <>
          <div className="auth-panel auth-account">
            <Avatar aria-hidden="true">MH</Avatar>
            <span>
              <strong>Mika Hoshino</strong>
              <span>{email}</span>
            </span>
            <Icon name="check-circle" weight="fill" />
          </div>
          <div className="auth-actions">
            <Button
              onClick={() => {
                setOutbox(EMPTY_OUTBOX);
                go("start", "You're signed out. Try another way in.");
              }}
            >
              Sign out
            </Button>
          </div>
        </>
      ),
    }),
  };

  const view = views[step]();
  const { back } = view;

  return (
    <div className="auth-template">
      <Card className="auth-frame">
        <Reflection step={step} busy={request.pending} />
        <div
          className="auth-pane"
          onClickCapture={(event) => {
            // A second click can hit a different button after the step changes.
            if (event.detail > 1 && clickVisit.current !== visit) {
              event.preventDefault();
              event.stopPropagation();
              return;
            }
            clickVisit.current = visit;
          }}
        >
          <div className="auth-brand">
            <span>Utsuri Studio</span>
            <Badge>Demo</Badge>
          </div>
          <FlowView
            viewKey={step}
            depth={STEPS[step].depth}
            headingLevel={1}
            title={view.title}
            description={view.description}
            onBack={back && (() => go(back))}
          >
            <React.Fragment key={visit}>{view.content}</React.Fragment>
          </FlowView>
        </div>
      </Card>
      <div className="auth-note">
        <p>
          Everything here runs in this tab with fictional people and services. Nothing you type is sent,
          logged or saved.
        </p>
        <Checkbox
          label="Fail the next request"
          checked={request.failing}
          onCheckedChange={request.simulateFailure}
        />
      </div>
    </div>
  );
}
