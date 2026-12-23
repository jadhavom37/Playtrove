import { PROFILE } from "../content/profile";
import Icon from "./Icon";
import styles from "./AboutDeveloper.module.css";

function AboutDeveloper() {
  return (
    <section className={styles.about} aria-labelledby="about-title">
      <div className={styles.who}>
        <h2 id="about-title">Hi, I'm {PROFILE.name}</h2>
        <p className={styles.role}>{PROFILE.role}</p>
        {PROFILE.intro.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
        <div className={styles.links}>
          {PROFILE.links.map((link) => (
            <a key={link.url} className="btn" href={link.url} target="_blank" rel="noreferrer">
              {link.label}
              <Icon name="external" size={16} />
            </a>
          ))}
        </div>
      </div>
      <dl className={styles.work}>
        {PROFILE.work.map((item) => (
          <div key={item.title}>
            <dt>{item.title}</dt>
            <dd>
              {item.text}{" "}
              {item.link ? (
                <a className="textLink" href={item.link.url} target="_blank" rel="noreferrer">
                  {item.link.label}
                </a>
              ) : null}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default AboutDeveloper;
