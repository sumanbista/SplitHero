"use client";

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  cleanGuestName,
  GUEST_NAME_COOKIE,
  GUEST_NAME_MAX_LENGTH,
} from "@/lib/groups/guest-name";

type GuestNameContextValue = {
  isGuest: boolean;
  /** undefined: never asked. Empty: asked and skipped. */
  name: string | undefined;
  save: (name: string) => void;
};

const GuestNameContext = createContext<GuestNameContextValue>({
  isGuest: false,
  name: undefined,
  save: () => {},
});

export function GuestNameProvider({
  isGuest,
  savedName,
  children,
}: {
  isGuest: boolean;
  savedName: string | undefined;
  children: ReactNode;
}) {
  const [name, setName] = useState(savedName);

  function save(value: string) {
    const nextName = cleanGuestName(value);
    document.cookie = `${GUEST_NAME_COOKIE}=${encodeURIComponent(nextName)}; Path=/; Max-Age=31536000; SameSite=Lax`;
    setName(nextName);
  }

  return (
    <GuestNameContext.Provider value={{ isGuest, name, save }}>
      {children}
    </GuestNameContext.Provider>
  );
}

/**
 * Place next to anything that writes to the activity log. It appears only for a
 * guest who has not been asked yet. Inside a form the answer, even a blank one,
 * is saved when the form is sent. Outside a form a typed name is saved on blur.
 */
export function GuestNameField({ className }: { className?: string }) {
  const { isGuest, name, save } = useContext(GuestNameContext);
  // Decided once, so the field does not vanish while its form is submitting.
  const [ask] = useState(isGuest && name === undefined);
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();

  useEffect(() => {
    const input = inputRef.current;
    const form = input?.form;
    if (!input || !form) return;

    // A native listener runs before the Server Action request is sent.
    const remember = () => save(input.value);
    form.addEventListener("submit", remember);
    return () => form.removeEventListener("submit", remember);
  });

  if (!ask) return null;

  return (
    <Field className={className}>
      <FieldLabel htmlFor={id}>
        What should we call you?{" "}
        <span className="text-muted-foreground">(optional)</span>
      </FieldLabel>
      <Input
        ref={inputRef}
        id={id}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onBlur={() => {
          if (!inputRef.current?.form && value.trim()) save(value);
        }}
        // Enter here must not submit a delete or archive form by accident.
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
        maxLength={GUEST_NAME_MAX_LENGTH}
        autoComplete="nickname"
      />
      <FieldDescription>
        So others can see who did this. No account needed.
      </FieldDescription>
    </Field>
  );
}

/** Shows a guest which name the activity log will use, and lets them change it. */
export function GuestNameStatus() {
  const { isGuest, name, save } = useContext(GuestNameContext);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");

  if (!isGuest || name === undefined) return null;

  if (!editing) {
    return (
      <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
        {name ? `Your changes show as “${name} (guest)”.` : "Your changes show as a guest."}
        <Button
          type="button"
          variant="link"
          className="h-auto p-0"
          onClick={() => {
            setValue(name);
            setEditing(true);
          }}
        >
          {name ? "Change name" : "Add your name"}
        </Button>
      </p>
    );
  }

  return (
    <form
      className="flex max-w-sm gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        save(value);
        setEditing(false);
      }}
    >
      <Input
        aria-label="Your name"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        maxLength={GUEST_NAME_MAX_LENGTH}
        autoComplete="nickname"
        autoFocus
      />
      <Button type="submit">Save</Button>
    </form>
  );
}
