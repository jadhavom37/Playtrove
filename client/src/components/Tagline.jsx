import { useEffect, useRef, useState } from "react";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { between } from "../lib/progress";
import styles from "./Tagline.module.css";

// Where the text sits on the screen when its first and last word light up.
const START = 0.8;
const END = 0.4;

/** Large text whose words light up one by one while you scroll. */
function Tagline({ lines }) {
  const block = useRef(null);
  const animated = useMediaQuery("(prefers-reduced-motion: no-preference)");
  const words = lines.map((line) => line.split(" "));
  const total = words.flat().length;
  const [lit, setLit] = useState(0);

  useEffect(() => {
    if (!animated) {
      return undefined;
    }
    let frame = 0;
    function measure() {
      frame = 0;
      const middle = block.current.getBoundingClientRect();
      const place = (middle.top + middle.height / 2) / window.innerHeight;
      const reached = Math.round(between(place, START, END) * total);
      // Words that are lit stay lit.
      setLit((count) => Math.max(count, reached));
    }
    function wake() {
      frame ||= requestAnimationFrame(measure);
    }
    measure();
    window.addEventListener("scroll", wake, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", wake);
    };
  }, [animated, total]);

  let index = 0;
  return (
    <section ref={block} className={styles.tagline} aria-label="What Playtrove is for">
      {words.map((line) => (
        <p key={line.join(" ")} className="heading-2">
          {line.map((word) => {
            index += 1;
            return (
              <span key={index} data-lit={!animated || index <= lit}>
                {word}{" "}
              </span>
            );
          })}
        </p>
      ))}
    </section>
  );
}

export default Tagline;
