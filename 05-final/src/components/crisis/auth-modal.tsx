"use client";

import * as React from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Rocket, ShieldCheck, UserRound } from "lucide-react";
import { register, login } from "@/lib/crisis/auth";
import type { User } from "@/lib/crisis/types";
import { speak, stopSpeaking } from "@/lib/crisis/speech";

type Mode = "login" | "register";

// What the voice says. `intent` is what happens right after signing in, e.g. "start the Case A tour".
function openSay(intent?: string | null) {
  return (
    "Welcome, commander. If you are not registered yet, please register a new profile. " +
    "If you already have one, click Login to log in as a crisis commander." +
    (intent ? ` Once you are in, I will ${intent}.` : "")
  );
}
function modeSay(mode: Mode, intent?: string | null) {
  return mode === "login"
    ? "Welcome back, commander. Enter your username and password to log in to your saved profile." +
        (intent ? ` Then I will ${intent}.` : "")
    : "Let's create your commander profile. Choose a username and a password of at least eight characters, then press Register." +
        (intent ? ` Then I will ${intent}.` : "");
}

export function AuthModal({
  open,
  onOpenChange,
  onAuthed,
  intent,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onAuthed: (u: User) => void;
  intent?: string | null;
}) {
  const [mode, setMode] = React.useState<Mode>("register");
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  // every time the modal opens, tell the person what to do; stop talking when it closes
  const intentRef = React.useRef(intent);
  React.useEffect(() => {
    intentRef.current = intent;
  }, [intent]);
  React.useEffect(() => {
    if (open) speak(openSay(intentRef.current));
    else stopSpeaking();
  }, [open]);

  function changeMode(m: Mode) {
    setMode(m);
    speak(modeSay(m, intent));
  }

  async function submit() {
    setBusy(true);
    try {
      const u =
        mode === "register" ? await register(username.trim(), password) : await login(username.trim(), password);
      toast.success(`Commander ${u.username} on deck`, {
        description: "Your profile & every crisis run are saved in this browser's IndexedDB.",
      });
      onAuthed(u);
      onOpenChange(false);
      setUsername("");
      setPassword("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-zinc-800 bg-zinc-950 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-zinc-100">
            <Rocket className="h-5 w-5 text-amber-400" />
            {mode === "login" ? "Welcome back, commander" : "Join Crisis Command"}
          </DialogTitle>
          <DialogDescription className="text-zinc-400">
            {mode === "login" ? (
              <>Log in to a profile saved on this device. New here? Switch to the Register tab.</>
            ) : (
              <>
                Not registered yet? Register below. Already a commander? Click <b className="text-amber-300">Login</b> to
                log in. Accounts are device-local: credentials live in{" "}
                <span className="font-mono text-amber-300">IndexedDB</span> (salted SHA-256, no server).
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        <Tabs value={mode} onValueChange={(v) => changeMode(v as Mode)}>
          <TabsList className="grid w-full grid-cols-2 bg-zinc-900">
            <TabsTrigger value="register">Register</TabsTrigger>
            <TabsTrigger value="login">Login</TabsTrigger>
          </TabsList>
          <TabsContent value="register" className="space-y-1">
            <AuthForm
              username={username}
              password={password}
              setUsername={setUsername}
              setPassword={setPassword}
              busy={busy}
              submitLabel="Register"
              onSubmit={submit}
              mode="register"
              hint="3-20 characters · starts with a letter · letters, numbers and _ only"
              pwHint="8+ characters. Any characters are allowed."
            />
          </TabsContent>
          <TabsContent value="login" className="space-y-1">
            <AuthForm
              username={username}
              password={password}
              setUsername={setUsername}
              setPassword={setPassword}
              busy={busy}
              submitLabel="Login"
              onSubmit={submit}
              mode="login"
              hint="Log back into an account saved on this device."
            />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function AuthForm({
  username,
  password,
  setUsername,
  setPassword,
  busy,
  submitLabel,
  onSubmit,
  hint,
  pwHint,
  mode,
}: {
  username: string;
  password: string;
  setUsername: (s: string) => void;
  setPassword: (s: string) => void;
  busy: boolean;
  submitLabel: string;
  onSubmit: () => void;
  hint: string;
  pwHint?: string;
  mode: "login" | "register";
}) {
  return (
    <form
      className="space-y-4 pt-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!busy) onSubmit();
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="cm-username" className="text-zinc-300">
          Username
        </Label>
        <div className="relative">
          <UserRound className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-600" />
          <Input
            id="cm-username"
            autoComplete="username"
            className="border-zinc-800 bg-zinc-900 pl-9 text-zinc-100 placeholder:text-zinc-600"
            placeholder="e.g. festival_lead"
            value={username}
            onChange={(e) =>
              // while registering, characters a username may not contain are dropped as you type
              setUsername(mode === "register" ? e.target.value.replace(/[^A-Za-z0-9_]/g, "") : e.target.value)
            }
            maxLength={mode === "register" ? 20 : 64}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
        </div>
        <p className="text-[11px] text-zinc-600">{hint}</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="cm-password" className="text-zinc-300">
          Password
        </Label>
        <div className="relative">
          <ShieldCheck className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-600" />
          <Input
            id="cm-password"
            type="password"
            autoComplete={submitLabel.startsWith("Create") ? "new-password" : "current-password"}
            className="border-zinc-800 bg-zinc-900 pl-9 text-zinc-100"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {pwHint && <p className="text-[11px] text-zinc-600">{pwHint}</p>}
      </div>
      <Button
        type="submit"
        disabled={busy || !username || !password}
        className="w-full bg-gradient-to-r from-amber-500 to-orange-600 font-bold text-zinc-950 hover:from-amber-400 hover:to-orange-500"
      >
        {busy ? "…" : submitLabel}
      </Button>
    </form>
  );
}
