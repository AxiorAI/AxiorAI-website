"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { withBase } from "@/lib/basePath";

// Showreel in the hero. Starts muted and looping (browsers only autoplay
// silent video). Click the video to play/pause, drag the timeline to seek,
// turn the sound on, or open it fullscreen. With "reduce motion" on it waits
// for a click instead of autoplaying.

// Bump VERSION whenever the video file is re-exported so browsers and the
// CDN fetch the new file instead of a cached copy.
const VERSION = "4";
const SRC = `/video/axiorai-showcase.mp4?v=${VERSION}`;
const POSTER = `/video/axiorai-showcase-poster.jpg?v=${VERSION}`;

function fmt(s: number) {
  if (!Number.isFinite(s)) return "0:00";
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}

export function HeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [scrubbing, setScrubbing] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    // Metadata can load before hydration attaches onLoadedMetadata.
    if (v.readyState >= 1) setDuration(v.duration);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce) v.play().catch(() => setPlaying(false));
  }, []);

  function toggleSound() {
    const v = ref.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
    if (!v.muted && v.paused) v.play();
  }

  function togglePlay() {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play();
    else v.pause();
  }

  function fullscreen() {
    const v = ref.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!v) return;
    if (v.requestFullscreen) v.requestFullscreen();
    else v.webkitEnterFullscreen?.(); // iOS Safari
  }

  // ── timeline scrubbing ────────────────────────────────
  function seekFromPointer(clientX: number) {
    const v = ref.current;
    const bar = barRef.current;
    if (!v || !bar || !v.duration) return;
    const r = bar.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    v.currentTime = f * v.duration;
    setTime(v.currentTime);
  }

  function onKeySeek(e: React.KeyboardEvent) {
    const v = ref.current;
    if (!v || !v.duration) return;
    const step = e.shiftKey ? 10 : 5;
    if (e.key === "ArrowRight") v.currentTime = Math.min(v.duration, v.currentTime + step);
    else if (e.key === "ArrowLeft") v.currentTime = Math.max(0, v.currentTime - step);
    else if (e.key === "Home") v.currentTime = 0;
    else if (e.key === "End") v.currentTime = v.duration;
    else return;
    e.preventDefault();
    setTime(v.currentTime);
  }

  const progress = duration ? time / duration : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 1.1, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="relative"
    >
      {/* soft accent glow behind the frame */}
      <div aria-hidden className="absolute -inset-6 rounded-[48px] bg-accent/15 blur-3xl" />

      {/* Squircle: real superellipse corners where corner-shape is supported
          (it needs a larger radius to look the same), rounded corners elsewhere. */}
      <div className="relative overflow-hidden rounded-[28px] border border-line-invert bg-ink shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] [corner-shape:squircle] supports-[corner-shape:squircle]:rounded-[56px]">
        <div className="relative aspect-[1280/716]">
          <video
            ref={ref}
            src={withBase(SRC)}
            poster={withBase(POSTER)}
            muted
            loop
            playsInline
            preload="metadata"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
            onDurationChange={(e) => setDuration(e.currentTarget.duration)}
            onTimeUpdate={(e) => {
              if (!scrubbing) setTime(e.currentTarget.currentTime);
            }}
            onClick={togglePlay}
            className="h-full w-full cursor-pointer object-cover"
            aria-label="AxiorAI showreel — click to play or pause"
          />

          {!playing && (
            <button
              type="button"
              onClick={togglePlay}
              aria-label="Play showreel"
              className="absolute inset-0 m-auto flex h-16 w-16 items-center justify-center border border-bone/30 bg-ink/85 text-xl text-bone backdrop-blur-sm transition-colors hover:border-bone hover:bg-ink"
            >
              ▶
            </button>
          )}
        </div>

        {/* timeline — click or drag to seek */}
        <div
          ref={barRef}
          role="slider"
          tabIndex={0}
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(time)}
          aria-valuetext={`${fmt(time)} of ${fmt(duration)}`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setScrubbing(true);
            seekFromPointer(e.clientX);
          }}
          onPointerMove={(e) => {
            if (scrubbing) seekFromPointer(e.clientX);
          }}
          onPointerUp={(e) => {
            e.currentTarget.releasePointerCapture(e.pointerId);
            setScrubbing(false);
          }}
          onPointerCancel={() => setScrubbing(false)}
          onKeyDown={onKeySeek}
          className="group/bar relative h-4 cursor-pointer touch-none outline-none"
        >
          <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 bg-bone/15 transition-[height] group-hover/bar:h-[5px] group-focus-visible/bar:h-[5px]">
            <div className="absolute inset-y-0 left-0 bg-accent" style={{ width: `${progress * 100}%` }} />
          </div>
          <div
            className={`absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 bg-bone transition-opacity ${
              scrubbing ? "opacity-100" : "opacity-0 group-hover/bar:opacity-100 group-focus-visible/bar:opacity-100"
            }`}
            style={{ left: `${progress * 100}%` }}
          />
        </div>

        {/* control rail */}
        <div className="flex items-center justify-between gap-4 px-6 pb-4 pt-1 font-mono text-[11px] uppercase tracking-label text-bone/70">
          <span className="tabular-nums">
            {fmt(time)} <span className="text-bone/35">/ {fmt(duration)}</span>
          </span>
          <span className="flex items-center gap-1">
            <ControlButton onClick={toggleSound} label={muted ? "Turn sound on" : "Mute"}>
              {muted ? "Sound off" : "Sound on"}
            </ControlButton>
            <ControlButton onClick={fullscreen} label="Watch fullscreen">
              ⤢
            </ControlButton>
          </span>
        </div>
      </div>
    </motion.div>
  );
}

function ControlButton({
  children,
  onClick,
  label,
}: {
  children: React.ReactNode;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="px-2 py-1 text-bone/70 transition-colors hover:bg-bone/10 hover:text-bone"
    >
      {children}
    </button>
  );
}
