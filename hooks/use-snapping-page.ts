"use client";

import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef } from "react";

const SNAP_CLASSES = ["snap-y", "snap-mandatory", "scroll-pt-(--header-h)"];
/** Scrolling further than this moves on to the next slide; one wheel notch is about 100. */
const STEP_PX = 30;
/** A pause this long ends a gesture. A trackpad keeps scrolling for a while after a flick. */
const GESTURE_GAP_MS = 120;

const matches = (query: string) => window.matchMedia(query).matches;

/** How far a slide is from its resting place right under the header. */
const offset = (slide: Element) =>
  slide.getBoundingClientRect().top - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
const atRest = (slide: Element) => Math.abs(offset(slide)) < 2;

/**
 * Makes the page itself stop at one child of the list at a time. It has to be the page:
 * wheel and touch input over YouTube's player only reach the page, not a list inside it.
 * Returns a function that brings a slide into view.
 */
export function useSnappingPage(listRef: RefObject<HTMLElement | null>) {
  const moving = useRef(false);

  const showSlide = useCallback((slide: Element) => {
    if (atRest(slide)) return;
    moving.current = true;
    slide.scrollIntoView({
      behavior: matches("(prefers-reduced-motion: reduce)") ? "instant" : "smooth",
      block: "start",
    });
  }, []);

  useLayoutEffect(() => {
    const { classList } = document.documentElement;
    classList.add(...SNAP_CLASSES);
    return () => classList.remove(...SNAP_CLASSES);
  }, []);

  // CSS alone returns to the same slide after a single wheel notch.
  useEffect(() => {
    let resting: Element | undefined;
    let lastScroll = 0;
    let stepped = false;
    const onScroll = ({ timeStamp }: Event) => {
      if (timeStamp - lastScroll > GESTURE_GAP_MS) stepped = false;
      lastScroll = timeStamp;
      const slides = [...(listRef.current?.children ?? [])];
      const arrived = slides.find(atRest);
      if (arrived) {
        resting = arrived;
        moving.current = false;
        return;
      }
      // Fingers drag the slide directly, and CSS finishes the move.
      if (moving.current || stepped || !matches("(pointer: fine)")) return;
      const from = resting?.isConnected ? resting : slides.at(0);
      if (!from) return;
      const distance = -offset(from);
      if (Math.abs(distance) < STEP_PX) return;
      const next = distance > 0 ? from.nextElementSibling : from.previousElementSibling;
      if (!next) return;
      stepped = true;
      showSlide(next);
    };
    document.addEventListener("scroll", onScroll, { passive: true });
    return () => document.removeEventListener("scroll", onScroll);
  }, [listRef, showSlide]);

  return showSlide;
}
