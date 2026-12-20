import { useCallback, useEffect, useRef, useState } from "react";

export function useSensoryFeedback() {
  const [support, setSupport] = useState({ sound: false, vibration: false });
  const [sound, setSound] = useState(false);
  const [vibration, setVibration] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const ticket = useRef(0);

  useEffect(() => {
    setSupport({
      sound: typeof AudioContext !== "undefined",
      vibration: typeof navigator.vibrate === "function",
    });
    return () => {
      ticket.current++;
      const ctx = audio.current;
      audio.current = null;
      if (ctx && ctx.state !== "closed") void ctx.close();
    };
  }, []);

  const play = useCallback(async () => {
    const request = ++ticket.current;
    if (vibration && support.vibration) {
      let accepted = false;
      try {
        accepted = navigator.vibrate(12);
      } catch {
        accepted = false;
      }
      if (!accepted) {
        setVibration(false);
        setSupport((s) => ({ ...s, vibration: false }));
      }
    }
    if (!sound || !support.sound) return;
    try {
      const ctx = (audio.current ??= new AudioContext());
      if (ctx.state === "suspended") await ctx.resume();
      if (request !== ticket.current || ctx.state !== "running") return;
      const tone = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      tone.frequency.value = 660;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.035, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      tone.connect(gain).connect(ctx.destination);
      tone.start(now);
      tone.stop(now + 0.07);
    } catch {
      if (request !== ticket.current) return;
      setSound(false);
      setSupport((s) => ({ ...s, sound: false }));
    }
  }, [sound, vibration, support]);

  const toggleSound = useCallback((value: boolean) => {
    ticket.current++;
    setSound(value);
  }, []);

  return {
    sound: sound && support.sound,
    vibration: vibration && support.vibration,
    support,
    setSound: toggleSound,
    setVibration,
    play,
  };
}
