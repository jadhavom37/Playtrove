import { Link } from "react-router-dom";
import { useTitle } from "../hooks/useTitle";

function NotFoundPage() {
  useTitle("Page not found");
  return (
    <div className="page">
      <h1>Nothing at this address</h1>
      <p style={{ margin: "0.75rem 0 1.25rem" }}>The page may have moved, or the link has a typo.</p>
      <Link className="btn btnPrimary" to="/browse">
        Browse all games
      </Link>
    </div>
  );
}

export default NotFoundPage;
