import AboutDeveloper from "../components/AboutDeveloper";
import { FAQ } from "../content/faq";
import { useTitle } from "../hooks/useTitle";
import styles from "./AboutPage.module.css";

function AboutPage() {
  useTitle("About");
  return (
    <div className={`page ${styles.about}`}>
      <h1>About Playtrove</h1>
      <div className={styles.answers}>
        {FAQ.map(({ question, answer }) => (
          <div key={question}>
            <h2>{question}</h2>
            {answer.split("\n\n").map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        ))}
      </div>
      <AboutDeveloper />
    </div>
  );
}

export default AboutPage;
