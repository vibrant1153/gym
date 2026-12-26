"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type TouchEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/types";
import type { SiteMediaAsset } from "@/lib/media/gallery";

interface HeroCarouselProps {
  eyebrow:string; primary:string; destination:string;
  slides: readonly SiteMediaAsset[];
  locale: Locale;
  accountHref: string;
  accountLabel: string;
}

export function HeroCarousel({eyebrow,primary,destination,
  slides,
  locale,
  accountHref,
  accountLabel,
}: HeroCarouselProps) {
  const dict = getDictionary(locale);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const safeSlides = slides.length > 0 ? slides : [];
  const count = safeSlides.length;
  const currentIndex = count > 0 ? activeIndex % count : 0;
  const currentSlide = safeSlides[currentIndex];

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);



  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.target===event.currentTarget && event.key===" ") {
      event.preventDefault();
      setIsPaused(value=>!value);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goNext();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goPrev();
    }
  }

  function handleTouchStart(event: TouchEvent<HTMLElement>) {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(event: TouchEvent<HTMLElement>) {
    const startX = touchStartX.current;
    const endX = event.changedTouches[0]?.clientX;
    touchStartX.current = null;
    if (startX == null || endX == null) return;
    const delta = endX - startX;
    if (Math.abs(delta) >= 40) {
      if (delta < 0) goNext();
      else goPrev();
    }
  }

  if (!currentSlide) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-keyshortcuts="Space ArrowLeft ArrowRight"
      data-paused={isPaused||reducedMotion}
      aria-label={dict.landing.heroEyebrow}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative w-full overflow-hidden border-b"
      style={{ borderColor: "var(--border)", backgroundColor: "#050706" }}
    >
      <div className="relative min-h-[85svh] w-full">
        {safeSlides.map((slide, idx) => {
          const isCurrent = idx === currentIndex;
          return (
            <div
              key={slide.id}
              aria-hidden={!isCurrent}
              className="absolute inset-0 overflow-hidden hero-layer"
              style={{
                opacity: isCurrent ? 1 : 0,
                pointerEvents: isCurrent ? "auto" : "none",
              }}
            >
              <Image
                src={slide.imageUrl}
                alt={slide.alt[locale]}
                fill
                unoptimized={slide.imageUrl.startsWith("/api/") || !slide.imageUrl.startsWith("/")}
                sizes="100vw"
                priority={idx === 0}
                data-paused={isPaused || reducedMotion ? "true" : "false"}
                className={isCurrent ? "hero-zoom-active object-cover" : "object-cover"}
              />
            </div>
          );
        })}

        <div className="hero-shade absolute inset-0"/>
        <div className="site-container hero-content relative flex min-h-[85svh] flex-col justify-center text-white">
          <p className="hero-eyebrow">{eyebrow}</p>
          <div className="hero-stack">
          {safeSlides.map(slide=><div key={slide.id} aria-hidden className="hero-title font-display invisible"><span className="hero-line">{slide.title[locale]}</span><span className="hero-line">{slide.highlight[locale]}</span></div>)}
          <h1 data-testid="hero-slide-title" className="font-display hero-title">
            <span className="hero-line"><span>{currentSlide.title[locale]}</span></span>{" "}
            <span className="hero-line"><span key={currentSlide.id} className="hero-highlight">{currentSlide.highlight[locale]}</span></span>
          </h1></div>
          <div className="hero-stack">{safeSlides.map(slide=><p key={slide.id} aria-hidden className="site-lead max-w-xl invisible">{slide.subtitle[locale]}</p>)}<p className="site-lead max-w-xl text-zinc-100">{currentSlide.subtitle[locale]}</p></div>
          <div className="hero-actions flex flex-wrap gap-3">
            <Link className="gym-action" href={accountHref}>{accountLabel}<ArrowRight size={18}/></Link>
            <Link className="gym-action secondary" href={destination}>{primary}</Link>
          </div>
          {count>1&&<div className="hero-controls">
            <div className="hero-bars">
            {safeSlides.map((item,i)=><button key={item.id} aria-label={dict.landing.heroSlideLabel+" "+(i+1)} aria-current={currentIndex===i?"true":undefined} onClick={()=>{if(i===currentIndex)setIsPaused(v=>!v);else setActiveIndex(i)}}>
             <span>{i===currentIndex&&<i key={item.id} style={{animationPlayState:isPaused||reducedMotion?"paused":"running"}} onAnimationEnd={()=>{if(!isPaused&&!reducedMotion)goNext()}}/>}</span>
            </button>)}
            </div>
          </div>}
        </div>
      </div>
    </section>
  );
}
