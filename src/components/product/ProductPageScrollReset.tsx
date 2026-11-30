"use client";

import { useLayoutEffect, useState } from "react";

export function ProductPageScrollReset({ resetKey }: { resetKey: string }) {
  const [show, setShow] = useState(true);

  useLayoutEffect(() => {
    setShow(true);
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlBehavior = html.style.scrollBehavior;
    const prevBodyBehavior = body.style.scrollBehavior;
    const prevRestore = "scrollRestoration" in window.history ? window.history.scrollRestoration : undefined;

    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
    html.style.scrollBehavior = "auto";
    body.style.scrollBehavior = "auto";

    let active = true;
    let frames = 0;
    let timeoutId: number | undefined;

    const forceTop = () => {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      html.scrollTop = 0;
      body.scrollTop = 0;
    };

    const cleanupStyles = () => {
      html.style.scrollBehavior = prevHtmlBehavior;
      body.style.scrollBehavior = prevBodyBehavior;
      if (prevRestore && "scrollRestoration" in window.history) window.history.scrollRestoration = prevRestore;
    };

    const done = () => {
      if (!active) return;
      active = false;
      cleanupStyles();
      forceTop();
      setShow(false);
    };

    const settle = () => {
      if (!active) return;
      forceTop();
      frames += 1;
      if (frames < 10) {
        window.requestAnimationFrame(settle);
        return;
      }
      done();
    };

    forceTop();
    window.requestAnimationFrame(settle);
    timeoutId = window.setTimeout(done, 300);

    return () => {
      active = false;
      if (timeoutId) window.clearTimeout(timeoutId);
      cleanupStyles();
    };
  }, [resetKey]);

  if (!show) return null;

  return (
    <div
      aria-hidden
      className="fixed inset-0 z-[9999] bg-[#F1F3F6] pointer-events-none"
      style={{ overscrollBehavior: "none" }}
    />
  );
}
