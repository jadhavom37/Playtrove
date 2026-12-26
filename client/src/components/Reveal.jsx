import { useEffect, useRef, useState } from "react";

/** A section that rises into place the first time it comes into view. */
function Reveal({ className = "", children, ...rest }) {
  const section = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" }
    );
    observer.observe(section.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={section} className={`reveal ${className}`} data-shown={shown} {...rest}>
      {children}
    </section>
  );
}

export default Reveal;
